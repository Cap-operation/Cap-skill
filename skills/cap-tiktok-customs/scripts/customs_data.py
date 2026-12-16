#!/usr/bin/env python3
"""船长海关大师的取数脚本：从联合国商品贸易统计数据库（UN Comtrade）取各国海关申报汇总的进出口数据。

只用 Python 标准库；只访问 comtradeapi.un.org 这一个地址；只读，不登录、不上传任何用户资料。
没配钥匙时走公开预览接口（每次最多 500 行，要排队）；本机环境变量 COMTRADE_SUBSCRIPTION_KEY
里有钥匙时走正式接口。钥匙只从环境变量读，不打印、不写进任何文件。

用法（Mac 用 python3，Windows 用 py -3）：
  customs_data.py hs "lithium-ion"                        按英文关键词或编码开头找 HS 编码
  customs_data.py country 美国                             把国家名换成代码
  customs_data.py import --market US --hs 850760          这个国家近几年进口多少、从哪些国家进
  customs_data.py export --from CN --hs 850760            这个国家近几年出口多少、卖去哪些国家
  customs_data.py markets --hs 850760 --year 2023         全世界哪些国家进口这个品最多
  customs_data.py status                                  看缓存位置、有没有配钥匙（不联网）
结果是 JSON。数字单位：金额是美元，进口按到岸价（CIF），出口按离岸价（FOB）。
"""
import argparse
import datetime
import hashlib
import json
import os
import shutil
import ssl
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

API = 'https://comtradeapi.un.org'
REF = API + '/files/v1/app/reference/'
AGENT = 'cap-customs/1.0'
KEY_ENV = 'COMTRADE_SUBSCRIPTION_KEY'
PREVIEW_GAP = 4.0            # 公开预览接口：两次请求之间至少隔这么多秒，太密会被拒（429）
REF_DAYS, DATA_DAYS = 30, 7  # 编码表缓存 30 天，取到的数据缓存 7 天
MAX_BYTES = 30 * 1024 * 1024

# 常见国家的中文名（ISO 三位代码）；没列到的照数据库的英文名显示。
ZH = {
    'USA': '美国', 'CAN': '加拿大', 'MEX': '墨西哥', 'BRA': '巴西', 'ARG': '阿根廷', 'CHL': '智利', 'COL': '哥伦比亚', 'PER': '秘鲁',
    'GBR': '英国', 'DEU': '德国', 'FRA': '法国', 'ITA': '意大利', 'ESP': '西班牙', 'NLD': '荷兰', 'BEL': '比利时', 'POL': '波兰',
    'SWE': '瑞典', 'CHE': '瑞士', 'AUT': '奥地利', 'IRL': '爱尔兰', 'PRT': '葡萄牙', 'DNK': '丹麦', 'NOR': '挪威', 'FIN': '芬兰',
    'CZE': '捷克', 'HUN': '匈牙利', 'ROU': '罗马尼亚', 'GRC': '希腊', 'TUR': '土耳其', 'RUS': '俄罗斯', 'UKR': '乌克兰',
    'CHN': '中国', 'HKG': '中国香港', 'MAC': '中国澳门', 'JPN': '日本', 'KOR': '韩国', 'IND': '印度', 'PAK': '巴基斯坦', 'BGD': '孟加拉国',
    'IDN': '印度尼西亚', 'VNM': '越南', 'THA': '泰国', 'MYS': '马来西亚', 'SGP': '新加坡', 'PHL': '菲律宾', 'KHM': '柬埔寨', 'MMR': '缅甸',
    'SAU': '沙特阿拉伯', 'ARE': '阿联酋', 'ISR': '以色列', 'QAT': '卡塔尔', 'KWT': '科威特', 'EGY': '埃及', 'ZAF': '南非', 'NGA': '尼日利亚',
    'KEN': '肯尼亚', 'MAR': '摩洛哥', 'AUS': '澳大利亚', 'NZL': '新西兰', 'KAZ': '哈萨克斯坦', 'UZB': '乌兹别克斯坦', 'LKA': '斯里兰卡',
}
ZH_EXTRA = {'台湾': 490, '中国台湾': 490, '全世界': 0, '世界': 0, '全球': 0}  # 490 是数据库里“亚洲其他未列明地区”的代码


class Problem(Exception):
    def __init__(self, error, hint=''):
        super().__init__(error)
        self.error, self.hint = error, hint


def cache_dir():
    custom = os.environ.get('CAP_CUSTOMS_CACHE')
    if custom:
        base = custom
    elif sys.platform == 'darwin':
        base = os.path.expanduser('~/Library/Caches/cap-customs')
    elif os.name == 'nt':
        base = os.path.join(os.environ.get('LOCALAPPDATA') or os.path.expanduser('~'), 'cap-customs', 'cache')
    else:
        base = os.path.join(os.environ.get('XDG_CACHE_HOME') or os.path.expanduser('~/.cache'), 'cap-customs')
    os.makedirs(base, exist_ok=True)
    return base


def fresh(path, days):
    return os.path.isfile(path) and time.time() - os.path.getmtime(path) < days * 86400


def _curl(url, headers, timeout):
    """这台电脑的 Python 核对不了证书时的第二条路：系统自带的 curl。证书照样核对。"""
    curl = shutil.which('curl')
    if not curl:
        return None
    command = [curl, '-sS', '--max-time', str(timeout), '--max-filesize', str(MAX_BYTES), '-A', AGENT,
               '-w', '\n%{http_code}']
    for name, value in headers.items():
        command += ['-H', f'{name}: {value}']
    result = subprocess.run(command + [url], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    if result.returncode != 0:
        return None
    body, _, code = result.stdout.rpartition(b'\n')
    return (int(code), body, None) if code.isdigit() else None


def http_get(url, headers=None, timeout=45):
    """返回 (状态码, 内容, 服务器要求等待的秒数)。只允许访问联合国贸易库这一个地址。"""
    if not url.startswith(API + '/'):
        raise Problem('只允许访问联合国贸易库的地址。')
    headers = dict(headers or {})
    request = urllib.request.Request(url, headers={'User-Agent': AGENT, 'Accept': 'application/json', **headers})
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.status, response.read(MAX_BYTES + 1), None
    except urllib.error.HTTPError as error:
        wait = error.headers.get('Retry-After') if error.headers else None
        return error.code, error.read(200000), int(wait) if wait and wait.isdigit() else None
    except (urllib.error.URLError, OSError) as error:
        reason = getattr(error, 'reason', error)
        if isinstance(reason, ssl.SSLError):
            answer = _curl(url, headers, timeout)
            if answer:
                return answer
            raise Problem('这台电脑的 Python 核对不了联合国贸易库的证书，没法安全取数。')
        raise Problem('连不上联合国贸易库，检查网络后再试。')


def load_ref(name):
    """编码表：国家、HS 商品编码、数量单位。下载一次，缓存 30 天。"""
    path = os.path.join(cache_dir(), 'ref-' + name)
    if not fresh(path, REF_DAYS):
        status, body, _ = http_get(REF + name, timeout=90)
        if status != 200 or not body.strip().startswith((b'{', b'[', b'\xef\xbb\xbf')):
            if os.path.isfile(path):
                return json.load(open(path, encoding='utf-8'))  # 下不到新的就先用旧的
            raise Problem(f'没取到编码表 {name}（返回 {status}）。', '过几分钟再试。')
        data = json.loads(body.decode('utf-8-sig'))
        rows = data.get('results', data) if isinstance(data, dict) else data
        if not rows:
            raise Problem(f'编码表 {name} 是空的。', '过几分钟再试。')
        with open(path + '.tmp', 'w', encoding='utf-8') as handle:
            json.dump(rows, handle, ensure_ascii=False)
        os.replace(path + '.tmp', path)
    return json.load(open(path, encoding='utf-8'))


_AREAS = None


def areas():
    """代码 → {code, name, iso2, iso3, zh, reporter, group}。"""
    global _AREAS
    if _AREAS is None:
        table = {}
        for row in load_ref('Reporters.json'):
            code = row.get('reporterCode')
            table[code] = {'code': code, 'name': row.get('reporterDesc') or row.get('text'), 'iso2': row.get('reporterCodeIsoAlpha2'),
                           'iso3': row.get('reporterCodeIsoAlpha3'), 'reporter': True, 'group': bool(row.get('isGroup')),
                           'ended': bool(row.get('entryExpiredDate'))}
        for row in load_ref('partnerAreas.json'):
            code = row.get('PartnerCode')
            table.setdefault(code, {'code': code, 'name': row.get('PartnerDesc') or row.get('text'), 'iso2': row.get('PartnerCodeIsoAlpha2'),
                                    'iso3': row.get('PartnerCodeIsoAlpha3'), 'reporter': False, 'group': bool(row.get('isGroup')),
                                    'ended': bool(row.get('entryExpiredDate'))})
        for item in table.values():
            item['zh'] = ZH.get(item.get('iso3') or '')
        _AREAS = table
    return _AREAS


def area_label(code):
    item = areas().get(code)
    if code == 0:
        return {'code': 0, 'name': 'World', 'zh': '全世界'}
    if not item:
        return {'code': code, 'name': f'代码 {code}', 'zh': None}
    return {'code': code, 'name': item['name'], 'zh': item['zh'], 'iso3': item.get('iso3')}


def resolve_area(text, need_reporter=False):
    token = str(text).strip()
    table = areas()
    hits = []
    if token in ZH_EXTRA:
        hits = [ZH_EXTRA[token]]
    elif token.isdigit():
        hits = [int(token)] if int(token) in table or int(token) == 0 else []
    else:
        low = token.lower()
        live = [a for a in table.values() if not a['ended']] or list(table.values())
        for pick in (lambda a: a['zh'] == token,
                     lambda a: (a['iso2'] or '').lower() == low or (a['iso3'] or '').lower() == low,
                     lambda a: (a['name'] or '').lower() == low,
                     lambda a: low in (a['name'] or '').lower()):
            hits = [a['code'] for a in live if pick(a)]
            if hits:
                break
    if need_reporter:
        hits = [code for code in hits if code in table and table[code]['reporter']]
    if len(hits) > 1:   # 同一个国家在表里常有好几行（旧时期的、只当伙伴国用的）：只剩一个现行申报国时就用它
        current = [code for code in hits if table[code]['reporter'] and not table[code]['ended']]
        if len(current) == 1:
            hits = current
    if len(hits) == 1:
        return hits[0]
    if not hits:
        raise Problem(f'没认出国家“{token}”。', '换成英文名或两位、三位国家代码，例如 US、DEU；用 country 命令可以先查。')
    names = '、'.join(f"{table[c]['name']}({c})" for c in hits[:8])
    raise Problem(f'“{token}”对上了不止一个：{names}。', '换成更准确的名字或直接给代码。')


def hs_table():
    return {str(row['id']): row for row in load_ref('HS.json') if str(row.get('id', '')).isdigit()}


def hs_text(row):
    text = row.get('text') or ''
    return text.split(' - ', 1)[1] if ' - ' in text else text


def hs_search(query, limit=20):
    table = hs_table()
    query = query.strip()
    if query.replace('.', '').isdigit():
        prefix = query.replace('.', '')
        found = [row for code, row in table.items() if code.startswith(prefix)]
        found.sort(key=lambda row: (len(str(row['id'])), str(row['id'])))
    else:
        words = [word for word in query.lower().replace(',', ' ').split() if word]
        if not words:
            raise Problem('要给一个英文关键词或编码开头。')
        scored = []
        for code, row in table.items():
            text = hs_text(row).lower()
            if all(word in text for word in words):
                scored.append((0 if len(code) == 6 else 1, len(text), code, row))
        scored.sort(key=lambda item: item[:3])
        found = [item[3] for item in scored]
    return [{'code': str(row['id']), 'digits': len(str(row['id'])), 'description': hs_text(row),
             'parent': row.get('parent')} for row in found[:limit]], len(found)


def check_hs(code):
    code = str(code).replace('.', '').strip()
    if not code.isdigit() or len(code) not in (2, 4, 6):
        raise Problem(f'HS 编码“{code}”不对：要 2、4 或 6 位数字。', '各国自己加的第 7 位以后这里查不到，只取前 6 位。')
    row = hs_table().get(code)
    if not row:
        raise Problem(f'编码表里没有 {code}。', '用 hs 命令按英文关键词找一下。')
    return code, hs_text(row)


def _wait_turn():
    """公开预览接口要排队：跨多次运行也隔开。"""
    stamp = os.path.join(cache_dir(), 'last-preview')
    try:
        gap = PREVIEW_GAP - (time.time() - os.path.getmtime(stamp))
    except OSError:
        gap = 0
    if gap > 0:
        time.sleep(gap)
    open(stamp, 'w').close()


def trade_rows(params):
    """取一个年份的进出口记录。返回 (记录, 取数时间, 是不是从缓存来的, 是不是碰到了 500 行上限)。"""
    key = os.environ.get(KEY_ENV, '').strip()
    path = '/data/v1/get/C/A/HS' if key else '/public/v1/preview/C/A/HS'
    url = API + path + '?' + urllib.parse.urlencode(params)
    cached = os.path.join(cache_dir(), 'data-' + hashlib.sha256(url.encode()).hexdigest()[:24] + '.json')
    if fresh(cached, DATA_DAYS):
        saved = json.load(open(cached, encoding='utf-8'))
        return saved['rows'], saved['fetched_at'], True, saved.get('capped', False)
    waits = [8, 20]
    while True:
        if not key:
            _wait_turn()
        status, body, retry_after = http_get(url, {'Ocp-Apim-Subscription-Key': key} if key else None)
        if status == 200:
            break
        if status == 429 and waits:
            time.sleep(max(waits.pop(0), min(retry_after or 0, 60)))
            continue
        if status == 429:
            raise Problem('联合国贸易库暂时限制了查询次数。', '等一两分钟再试；同一个网络很多人一起查时更容易碰到，可以各自配一把钥匙。')
        if status in (401, 403):
            raise Problem('钥匙没通过。' if key else '联合国贸易库拒绝了这次查询。', '钥匙失效或没开通数据接口，请本人到官网核对。' if key else '过一会儿再试。')
        raise Problem(f'联合国贸易库返回了错误（{status}）。', '过几分钟再试；一直不行就换个年份或编码试一下。')
    try:
        payload = json.loads(body.decode('utf-8-sig'))
        rows = payload['data']
    except (ValueError, KeyError, TypeError):
        raise Problem('联合国贸易库返回的内容读不懂。', '过几分钟再试。')
    rows = [row for row in rows if row.get('motCode') in (0, None) and row.get('customsCode') in ('C00', None)
            and row.get('partner2Code') in (0, None)]   # 只留总计行，避免按运输方式、海关程序拆开的行被重复加
    keep = ('period', 'reporterCode', 'partnerCode', 'flowCode', 'cmdCode', 'classificationCode', 'primaryValue', 'cifvalue',
            'fobvalue', 'qty', 'qtyUnitCode', 'isQtyEstimated', 'netWgt', 'isNetWgtEstimated', 'isReported', 'isAggregate')
    rows = [{name: row.get(name) for name in keep} for row in rows]
    fetched_at = datetime.datetime.now().astimezone().isoformat(timespec='seconds')
    capped = not key and len(payload['data']) >= 500
    with open(cached + '.tmp', 'w', encoding='utf-8') as handle:
        json.dump({'rows': rows, 'fetched_at': fetched_at, 'capped': capped}, handle)
    os.replace(cached + '.tmp', cached)
    return rows, fetched_at, False, capped


def units():
    try:
        return {row.get('qtyCode'): row.get('qtyAbbr') for row in load_ref('QuantityUnits.json')}
    except Problem:
        return {}


def parse_years(text, default_count=4):
    this_year = datetime.date.today().year
    if not text:
        return list(range(this_year - default_count, this_year))
    years = set()
    for part in str(text).replace('，', ',').split(','):
        part = part.strip()
        if '-' in part:
            first, last = part.split('-', 1)
            years.update(range(int(first), int(last) + 1))
        elif part:
            years.add(int(part))
    years = sorted(years)
    if not years or years[0] < 1990 or years[-1] > this_year or len(years) > 8:
        raise Problem('年份不对：要 1990 到今年之间，一次最多 8 年。', '例如 --years 2021-2024。')
    return years


def pct(part, whole):
    return round(part / whole * 100, 1) if whole else None


def flow(reporter, hs_code, hs_desc, years, direction, top):
    """direction 'M'：这个国家进口多少、从哪进；'X'：这个国家出口多少、卖去哪。"""
    unit_names = units()
    out, missing, stamps, from_cache, editions, capped_any = [], [], [], [], set(), False
    for year in years:
        rows, fetched_at, cached, capped = trade_rows({'reporterCode': reporter, 'flowCode': direction, 'period': year, 'cmdCode': hs_code})
        capped_any = capped_any or capped
        stamps.append(fetched_at)
        from_cache.append(cached)
        if not rows:
            missing.append(year)
            continue
        world = next((row for row in rows if row['partnerCode'] == 0), None)
        partners = sorted((row for row in rows if row['partnerCode'] != 0 and row.get('primaryValue')),
                          key=lambda row: -row['primaryValue'])
        total = world['primaryValue'] if world and world.get('primaryValue') else sum(row['primaryValue'] for row in partners)
        base = world or {}
        editions.add((world or partners[0]).get('classificationCode') if (world or partners) else None)
        ranked = [{'rank': index + 1, **area_label(row['partnerCode']), 'value_usd': round(row['primaryValue']),
                   'share_pct': pct(row['primaryValue'], total)} for index, row in enumerate(partners)]
        china = next((item for item in ranked if item['code'] == 156), None)
        qty, weight = base.get('qty') or None, base.get('netWgt') or None
        out.append({
            'year': year, 'total_value_usd': round(total) if total else None,
            'quantity': qty, 'quantity_unit': unit_names.get(base.get('qtyUnitCode')), 'quantity_estimated': bool(base.get('isQtyEstimated')),
            'net_weight_kg': round(weight) if weight else None, 'net_weight_estimated': bool(base.get('isNetWgtEstimated')),
            'usd_per_unit': round(total / qty, 2) if total and qty else None,
            'usd_per_kg': round(total / weight, 2) if total and weight else None,
            'partner_count': len(ranked), 'top_partners': ranked[:top],
            'china': ({'rank': china['rank'], 'value_usd': china['value_usd'], 'share_pct': china['share_pct']} if china
                      else None) if reporter != 156 else None,
            'hs_edition': (world or (partners[0] if partners else {})).get('classificationCode'),
            'world_total_from': '数据库给的全世界合计' if world else '各伙伴国相加',
        })
    for index, item in enumerate(out):
        before = next((other for other in out if other['year'] == item['year'] - 1), None)
        item['yoy_pct'] = (round((item['total_value_usd'] / before['total_value_usd'] - 1) * 100, 1)
                           if before and before['total_value_usd'] and item['total_value_usd'] else None)
    cagr = None
    if len(out) >= 2 and out[0]['total_value_usd'] and out[-1]['total_value_usd'] and out[-1]['year'] > out[0]['year']:
        cagr = round(((out[-1]['total_value_usd'] / out[0]['total_value_usd']) ** (1 / (out[-1]['year'] - out[0]['year'])) - 1) * 100, 1)
    notes = common_notes(direction)
    if missing:
        notes.insert(0, f"{'、'.join(map(str, missing))} 年没有取到数据：这个国家可能还没向联合国报这一年，不代表进出口为零。")
    if len(editions - {None}) > 1:
        notes.insert(0, '这几年用的 HS 编码版本不一样（见每年的 hs_edition），同一个 6 位编码包含的商品范围可能变过，跨年比较要留意。')
    if capped_any:
        notes.insert(0, '有的年份碰到了公开预览接口 500 行的上限，伙伴国可能不全。')
    return {
        'ok': True, 'kind': 'import_by_market' if direction == 'M' else 'export_by_country',
        'country': area_label(reporter), 'hs': {'code': hs_code, 'description': hs_desc},
        'direction': '进口' if direction == 'M' else '出口',
        'value_basis': '美元，到岸价 CIF（进口国海关申报）' if direction == 'M' else '美元，离岸价 FOB（出口国海关申报）',
        'years': out, 'years_without_data': missing,
        'growth_first_to_last_year_cagr_pct': cagr,
        'notes': notes, 'source': source_block(stamps, from_cache),
    }


def markets(hs_code, hs_desc, year, top):
    rows, fetched_at, cached, capped = trade_rows({'flowCode': 'M', 'period': year, 'cmdCode': hs_code, 'partnerCode': 0})
    table = areas()
    rows = [row for row in rows if row.get('primaryValue') and not table.get(row['reporterCode'], {}).get('group')]
    rows.sort(key=lambda row: -row['primaryValue'])
    total = sum(row['primaryValue'] for row in rows)
    ranked = [{'rank': index + 1, **area_label(row['reporterCode']), 'import_value_usd': round(row['primaryValue']),
               'share_of_listed_pct': pct(row['primaryValue'], total)} for index, row in enumerate(rows)]
    notes = common_notes('M')
    notes.insert(0, f'只排了已经向联合国报了 {year} 年数据的 {len(ranked)} 个国家和地区；没报的不在榜上，占比是“占榜上合计”，不是占全球。')
    if capped:
        notes.insert(0, '碰到了公开预览接口 500 行的上限，名单可能不全。')
    return {'ok': True, 'kind': 'top_import_markets', 'hs': {'code': hs_code, 'description': hs_desc}, 'year': year,
            'value_basis': '美元，到岸价 CIF（进口国海关申报）', 'reporting_countries': len(ranked),
            'listed_total_usd': round(total) if total else None, 'top_markets': ranked[:top],
            'notes': notes, 'source': source_block([fetched_at], [cached])}


def common_notes(direction):
    return [
        '这是各国海关申报后汇总的国家级统计，只到“国家 × 6 位 HS 编码”，看不到具体买家、卖家和每一票货。',
        '6 位 HS 编码是一个品类，通常比单个商品宽；它说明这个品类的进口盘子和来源，不等于某个平台上的销量。',
        '年度数据通常滞后几个月到一年多，最近一年可能缺或之后被修订。',
        '跨境小包、低货值免税包裹在不少国家不完整计入海关统计，电商直发的量可能被低估。',
        '数据来自联合国商品贸易统计数据库（UN Comtrade），按它的使用条款只能自己用、引用结论并注明出处，不能把原始数据整表转发或转卖。',
    ]


def source_block(stamps, from_cache):
    return {'name': '联合国商品贸易统计数据库（UN Comtrade）', 'site': 'https://comtradeplus.un.org/',
            'access': '正式接口（本机钥匙）' if os.environ.get(KEY_ENV, '').strip() else '公开预览接口（不用钥匙，每次最多 500 行）',
            'fetched_at': max(stamps) if stamps else None, 'served_from_local_cache': all(from_cache) if from_cache else False,
            'cache_days': DATA_DAYS}


def main(argv=None):
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding='utf-8')
        except (AttributeError, ValueError):
            pass
    parser = argparse.ArgumentParser(description='船长海关大师：联合国贸易库进出口数据（只读）')
    sub = parser.add_subparsers(dest='command', required=True)
    one = sub.add_parser('hs', help='按英文关键词或编码开头找 HS 编码')
    one.add_argument('query')
    one.add_argument('--limit', type=int, default=20)
    one = sub.add_parser('country', help='把国家名换成代码')
    one.add_argument('name')
    for name, flag, text in (('import', '--market', '进口国'), ('export', '--from', '出口国')):
        one = sub.add_parser(name, help=f'{text}近几年的数据和伙伴国排名')
        one.add_argument(flag, dest='country', required=True, help=text + '：中文名、英文名或国家代码')
        one.add_argument('--hs', required=True, help='2、4 或 6 位 HS 编码')
        one.add_argument('--years', help='例如 2021-2024 或 2022,2024；不写就取最近 4 个完整年份')
        one.add_argument('--top', type=int, default=8)
    one = sub.add_parser('markets', help='全世界哪些国家进口这个品最多')
    one.add_argument('--hs', required=True)
    one.add_argument('--year', type=int, help='不写就取前年（最近一年很多国家还没报）')
    one.add_argument('--top', type=int, default=15)
    sub.add_parser('status', help='看缓存位置和有没有配钥匙（不联网）')
    args = parser.parse_args(argv)
    try:
        if args.command == 'status':
            result = {'ok': True, 'cache_dir': cache_dir(), 'key_configured': bool(os.environ.get(KEY_ENV, '').strip()),
                      'key_env': KEY_ENV, 'endpoint': API,
                      'mode': '正式接口' if os.environ.get(KEY_ENV, '').strip() else '公开预览接口（不用钥匙）'}
        elif args.command == 'hs':
            found, total = hs_search(args.query, max(1, min(args.limit, 100)))
            result = {'ok': True, 'query': args.query, 'matches': total, 'shown': len(found), 'codes': found,
                      'notes': ['编码表是英文的，中文商品名先换成英文关键词再查；一个词查不到就换近义词或只留核心词。',
                                '归到哪个编码以进口国海关的认定为准，这里只是按文字找到的候选，不是归类结论。']}
        elif args.command == 'country':
            code = resolve_area(args.name)
            result = {'ok': True, **area_label(code), 'can_be_reporter': areas().get(code, {}).get('reporter', False)}
        elif args.command in ('import', 'export'):
            reporter = resolve_area(args.country, need_reporter=True)
            hs_code, hs_desc = check_hs(args.hs)
            result = flow(reporter, hs_code, hs_desc, parse_years(args.years), 'M' if args.command == 'import' else 'X',
                          max(1, min(args.top, 30)))
        else:
            hs_code, hs_desc = check_hs(args.hs)
            year = args.year or datetime.date.today().year - 2
            parse_years(str(year))
            result = markets(hs_code, hs_desc, year, max(1, min(args.top, 50)))
    except Problem as problem:
        print(json.dumps({'ok': False, 'error': problem.error, 'hint': problem.hint}, ensure_ascii=False, indent=2))
        return 2
    except ValueError:
        print(json.dumps({'ok': False, 'error': '参数里的年份或数字不对。', 'hint': '例如 --years 2021-2024。'}, ensure_ascii=False, indent=2))
        return 2
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == '__main__':
    sys.exit(main())
