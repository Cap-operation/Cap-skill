#!/usr/bin/env python3
"""把「视觉卡、公司卡 → 公司配置」拼成一个能打开的工作台文件夹。标准库实现。

用法（详见 references/build-and-debug.md）：
  python3 new_workbench.py --list-parts
  python3 new_workbench.py --list-templates
  python3 new_workbench.py --template tiktok-shop --out <目录> --gallery   # 第一步：还没问需求就先给老板看效果
  python3 new_workbench.py --template tiktok-shop --name "老板的公司名" --out <目录> --gallery --update   # 名字上墙：换成老板的公司名再刷新
  python3 new_workbench.py --company company.json --check
  python3 new_workbench.py --company company.json --out <工作台目录>
  python3 new_workbench.py --company company.json --out <工作台目录> --update   # 已有工作台：只换核心、零件和配置
  python3 new_workbench.py --company company.json --out <工作台目录> --gallery  # 风格画廊：装上全部零件，用老板的岗位实时预览
  python3 new_workbench.py --template tiktok-shop --look hq-art --out <目录> --gallery        # 开场选了“2027船长3D工作台”
  python3 new_workbench.py --template tiktok-shop --look opc-pixel --out <目录> --gallery   # 开场选了“船长OPC超级个体”
  python3 new_workbench.py --list-looks

--look 是开场二选一定下的画面，写进 company.json 的 theme.look（见 references/state-contract.md）：
  hq-art       2027船长3D工作台：把 assets/looks/hq-art/ 带进工作台的 hq-art/，index.html 打开就跳到它当首页
             （地址带 ?shell=1 或 ?preview=1 时仍是原来的工作台外壳）；这个文件夹还没装好时只提醒，
             先用船长OPC超级个体当首页生成，配置里仍记着 hq-art，装好后 --update 一次就换上
  opc-pixel  船长OPC超级个体：把 assets/looks/opc-pixel/ 带进工作台的 opc-pixel/ 当首页（像素办公室整页画面）；
             原来的工作台外壳仍在 index.html?shell=1，外壳里的首页大画面用零件库的像素办公室

company.json 字段见 references/state-contract.md（纯 JSON，不带 window.WB_COMPANY 前缀）。
生成时会在输出文件夹里另存一份 company.json，以后 --update 就用这一份。
还会放进 AGENTS.md、CLAUDE.md 和 .gitignore（这两个只在没有时新建；.gitignore 挡住 connectors/local_config.json）
和 给AI看的说明/（本技能 references 的副本），
老板用 AI 编程工具打开工作台文件夹时，工具会先读到规矩。
老板自己的改动放 custom/：custom.css、custom.js、parts/<id>/，更新时不动，并自动挂进 index.html。
"""

import argparse
import json
import re
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ASSETS = HERE.parent / 'assets'
STARTER = ASSETS / 'starter'
PARTS = ASSETS / 'parts'
TEMPLATES = ASSETS / 'templates'
LOOKS_DIR = ASSETS / 'looks'
# 开场二选一的两种画面；对老板只用这里的中文名（和 SKILL.md、references/visual-discovery.md、总入口一致）
LOOKS = {
    'hq-art': '2027船长3D工作台',
    'opc-pixel': '船长OPC超级个体',
}
FALLBACK_LOOK = 'opc-pixel'  # 3D 画面还没装好时先用它
# 首页是像素整页画面时，外壳（index.html?shell=1）的首页大画面用像素办公室零件，背景、动感、庆祝、开场按“温暖有人味”这一组配
PIXEL_OFFICE_THEME = {'fx': ['bokeh'], 'motion': 'normal', 'celebrate': 'confetti', 'opening': 'boot'}
PIXEL_OFFICE_PALETTES = ('aurora', 'jade')
REFERENCES = HERE.parent / 'references'
SKILLS_DIR = HERE.parent.parent
# 带路菜单里“搭知识库”“自学”两条路、接工具要用的说明，从兄弟模块复制；文件名避开 AGENTS.md / CLAUDE.md，免得被 AI 工具当成本文件夹的规矩
EXTRA_NOTES = [
    ('cap-tiktok-knowledge/references/why-and-framework.md', '知识库/why-and-framework.md'),
    ('cap-tiktok-knowledge/assets/vault-AGENTS.md', '知识库/vault-AGENTS.md'),
    ('cap-tiktok-knowledge/references/opc-five-steps.md', '知识库/opc-five-steps.md'),
    ('cap-tiktok-knowledge/assets/reuse-review.md', '知识库/reuse-review.md'),
    ('cap-tiktok-learning/assets/learning-folder/AGENTS.md', '自学/learning-AGENTS.md'),
    ('cap-tiktok-okr/references/okr-method.md', 'OKR/okr-method.md'),
    ('cap-tiktok-okr/references/opc-okr-library.md', 'OKR/opc-okr-library.md'),
    ('cap-tiktok-okr/references/check-in-and-review.md', 'OKR/check-in-and-review.md'),
    ('cap-tiktok-okr/assets/okr-template.md', 'OKR/okr-template.md'),
    # 接口三步引导、接入目录、接入 SOP 归船长接口大师；工作台里的 AGENTS.md 仍按原文件名读它们
    ('cap-tiktok-connect/references/connect-wizard.md', 'connect-wizard.md'),
    ('cap-tiktok-connect/references/connect-discovery.md', 'connect-discovery.md'),
    ('cap-tiktok-connect/references/connect-sop.md', 'connect-sop.md'),
    ('cap-tiktok-connect/references/connect-catalog.md', 'connect-catalog.md'),
    ('cap-tiktok-connect/references/connect-beyond-ecommerce.md', 'connect-beyond-ecommerce.md'),
]
PALETTES = {'cyber', 'neon', 'aurora', 'amber', 'jade', 'ice'}
# 2027船长3D工作台（hq-art）的定制字段 theme.look_options.hq_art，见 references/state-contract.md
HQ_SLOTS = ['08', '06', '15', '03', '04', '05', '12', '10', '07', '11']  # 楼里 10 间房的固定位置（楼的布局不变）
HQ_SLOT_WHERE = {'08': '中间左 · 图书室', '06': '中间右 · 总入口（派单从这里出发）', '15': '上排第 1 间', '03': '上排第 2 间',
                 '04': '上排第 3 间', '05': '上排第 4 间', '12': '左边大间', '10': '右边大间', '07': '左下大间', '11': '右下大间'}
HQ_ROUTE = ['15', '03', '04', '11', '05', '10']  # “跑一单”依次经过的房间
HQ_SLOT_SKILL = {'15': 'cap-tiktok-customs', '03': 'cap-tiktok-selection', '04': 'cap-tiktok-creative', '05': 'cap-tiktok-ads',
                 '12': 'cap-tiktok-social', '08': 'cap-tiktok-knowledge', '06': 'cap-skill', '10': 'cap-tiktok-service',
                 '07': 'cap-tiktok-payments', '11': 'cap-tiktok-site'}
HQ_PALETTES = {'captain': '船长原色', 'ocean': '深海蓝', 'sunset': '落日橙'}
HQ_MODELS = {f'master-{s}' for s in HQ_SLOTS} | {f'staff-{g}{n}' for g in 'mf' for n in range(1, 5)} | {'boss'}
HQ_ROOM_KEYS = {'slot', 'role', 'no', 'name', 'group', 'color', 'master', 'call', 'plate', 'act', 'sum', 'can', 'try', 'note', 'say',
                'image', 'face', 'closeups', 'video', 'model', 'run', 'after', 'approve', 'detail'}
KEEP_ON_UPDATE = {'data/live.json', 'vendor', 'connectors/local_config.json'}


def load_parts(custom_dir=None):
    parts = {}
    for base, custom in ((PARTS, False), (custom_dir, True)):
        if base is None or not base.is_dir():
            continue
        for p in sorted(base.iterdir()):
            meta_file = p / 'part.json'
            if not (p.is_dir() and (p / 'part.js').is_file()):
                continue
            if custom and p.name in parts:
                print(f'提醒：custom/parts/{p.name} 和零件库里的零件同名，没用它；换一个 id')
                continue
            meta = json.loads(meta_file.read_text(encoding='utf-8')) if meta_file.is_file() else {'id': p.name}
            meta['_dir'] = p
            meta['_custom'] = custom
            parts[p.name] = meta
    return parts


def check(cfg, parts, gallery=False):
    errors, warns = [], []
    if gallery:
        theme = cfg.setdefault('theme', {})
        if theme.get('main_scene') not in parts:
            theme['main_scene'] = next(iter(parts))
        if theme.get('palette') not in PALETTES:
            theme['palette'] = 'cyber'
        theme.setdefault('role_default', theme['main_scene'])
    if cfg.get('schema') != 'cap-workbench/1':
        errors.append('schema 必须是 cap-workbench/1')
    name = (cfg.get('company') or {}).get('name')
    if not name:
        errors.append('company.name 必填')
    theme = cfg.get('theme') or {}
    if theme.get('main_scene') not in parts:
        errors.append(f'theme.main_scene「{theme.get("main_scene")}」不在零件库：{", ".join(parts)}')
    if theme.get('palette') not in PALETTES:
        errors.append(f'theme.palette 只能是 {", ".join(sorted(PALETTES))}')
    fx = theme.get('fx', ['grid'])
    fx = [fx] if isinstance(fx, str) else fx
    bad_fx = [x for x in fx if x not in {'grid', 'stars', 'rain', 'aurora', 'bokeh', 'scan'}]
    if bad_fx:
        errors.append(f'theme.fx 里有不认识的背景：{bad_fx}（可选 grid、stars、rain、aurora、bokeh、scan）')
    for key, allowed in (('motion', {'calm', 'normal', 'wild'}), ('celebrate', {'fireworks', 'confetti', 'comet', 'none'}), ('opening', {'boot', 'reveal', 'none'})):
        if theme.get(key) is not None and theme[key] not in allowed:
            errors.append(f'theme.{key} 只能是 {"、".join(sorted(allowed))}')
    for key in ('accent', 'accent2'):
        if theme.get(key) and not re.fullmatch(r'#[0-9a-fA-F]{6}', str(theme[key])):
            errors.append(f'theme.{key} 要写成 #RRGGBB 形式的颜色')
    look = theme.get('look')
    if look is not None and look not in LOOKS:
        errors.append(f'theme.look 只能是 {"、".join(LOOKS)}（{"、".join(LOOKS.values())}）')
    if look == 'opc-pixel' and theme.get('main_scene') != 'pixel-office':
        errors.append('theme.look 是船长OPC超级个体时，theme.main_scene 必须是 pixel-office（外壳里的首页大画面）')
    errors += check_hq_art(cfg)
    if theme.get('role_default') and theme['role_default'] not in parts:
        errors.append(f'theme.role_default「{theme["role_default"]}」不在零件库')
    roles = cfg.get('roles') or []
    if not 2 <= len(roles) <= 14:
        errors.append(f'岗位数量要在 2–14 个之间，现在是 {len(roles)}')
    ids = [r.get('id') for r in roles]
    if len(set(ids)) != len(ids):
        errors.append('岗位 id 有重复')
    for r in roles:
        rid = r.get('id') or '?'
        if not re.fullmatch(r'[a-z][a-z0-9-]{0,23}', rid):
            errors.append(f'岗位 id「{rid}」只能用小写英文、数字和连字符')
        if not r.get('name'):
            errors.append(f'岗位 {rid} 缺 name')
        if not r.get('duties'):
            warns.append(f'岗位 {rid} 没写 duties，模拟时只会显示“日常工作”')
        if not r.get('keywords'):
            warns.append(f'岗位 {rid} 没写 keywords，老板下令时很难自动派给它')
        if r.get('module') and r['module'] not in parts:
            errors.append(f'岗位 {rid} 的 module「{r["module"]}」不在零件库')
        if not r.get('module') and not theme.get('role_default'):
            warns.append(f'岗位 {rid} 没配 module，也没有 theme.role_default，点开会是空白')
        for k in ('token', 'password', 'secret', 'cookie', 'api_key'):
            if k in json.dumps(r, ensure_ascii=False).lower():
                errors.append(f'岗位 {rid} 的配置里出现了「{k}」字样：密钥类信息不能写进工作台')
    kpis = cfg.get('kpis') or []
    if not 3 <= len(kpis) <= 6:
        errors.append(f'顶栏数字要 3–6 个，现在是 {len(kpis)}')
    keys = [k.get('key') for k in kpis]
    if len(set(keys)) != len(keys):
        errors.append('kpis 的 key 有重复')
    flow_ids = {f.get('id') for f in cfg.get('flows') or []}
    for r in roles:
        if r.get('flow') and r['flow'] not in flow_ids:
            errors.append(f'岗位 {r.get("id")} 的 flow「{r["flow"]}」没有在 flows 里定义')
    live = cfg.get('live') or {}
    if live.get('enabled') and not live.get('url'):
        errors.append('live.enabled 为 true 时必须写 live.url')
    presets = (cfg.get('commands') or {}).get('presets') or []
    if not presets:
        warns.append('没有 commands.presets：派活栏不会有快捷指令')
    used = {theme.get('main_scene')} | {r.get('module') for r in roles if r.get('module')}
    if theme.get('role_default'):
        used.add(theme['role_default'])
    if len(used - {None}) < 3:
        warns.append('只用了 1–2 种零件，画面可能单调；建议岗位模块至少用 3 种不同零件')
    return errors, warns, sorted(u for u in used if u)


def check_hq_art(cfg):
    """theme.look_options.hq_art（2027船长3D工作台的定制）只查写错的地方；不写就用默认。"""
    errors = []
    h = ((cfg.get('theme') or {}).get('look_options') or {}).get('hq_art')
    if h is None:
        return errors
    if not isinstance(h, dict):
        return ['theme.look_options.hq_art 要写成 {…}']
    if h.get('palette') is not None and h['palette'] not in HQ_PALETTES:
        errors.append(f'hq_art.palette 只能是 {"、".join(HQ_PALETTES)}（{"、".join(HQ_PALETTES.values())}）')
    role_ids = {r.get('id') for r in cfg.get('roles') or []}
    rooms = h.get('rooms')
    if rooms is not None:
        if not isinstance(rooms, list) or len(rooms) > 10:
            return errors + ['hq_art.rooms 是一个列表，最多 10 间（3D 楼最多 10 间房）']
        slots, roles = [], []
        for x in rooms:
            if not isinstance(x, dict):
                errors.append('hq_art.rooms 里每一项要写成 {…}')
                continue
            s = str(x.get('slot'))
            if s not in HQ_SLOTS:
                errors.append(f'hq_art.rooms 的 slot「{s}」不对，只能是 {"、".join(HQ_SLOTS)}')
            slots.append(s)
            if x.get('role'):
                if x['role'] not in role_ids:
                    errors.append(f'hq_art.rooms 里 {s} 号房的 role「{x["role"]}」不是 roles 里的岗位 id')
                roles.append(x['role'])
            bad = set(x) - HQ_ROOM_KEYS
            if bad:
                errors.append(f'hq_art.rooms 里 {s} 号房有不认识的字段：{"、".join(sorted(bad))}')
            if x.get('color') and not re.fullmatch(r'#[0-9a-fA-F]{6}', str(x['color'])):
                errors.append(f'hq_art.rooms 里 {s} 号房的 color 要写成 #RRGGBB')
            if x.get('model') and x['model'] not in HQ_MODELS:
                errors.append(f'hq_art.rooms 里 {s} 号房的 model 只能是 master-XX、staff-m1…m4、staff-f1…f4、boss')
            files = [x.get('image'), x.get('face'), x.get('video')] + list(x.get('closeups') or [])
            for f in files:
                if f and (not isinstance(f, str) or re.match(r'^[a-z]+:', f, re.I) or f.startswith('/') or '..' in f):
                    errors.append(f'hq_art.rooms 里 {s} 号房的文件「{f}」要写成工作台文件夹里的相对路径，如 custom/hq-art/room-1.jpg（不用网址）')
        if len(set(slots)) != len(slots):
            errors.append('hq_art.rooms 里有重复的 slot')
        if len(set(roles)) != len(roles):
            errors.append('hq_art.rooms 里同一个岗位放进了两间房')
    for k in ('title', 'slogan', 'tagline', 'logo', 'owner'):
        if h.get(k) is not None and not isinstance(h[k], str):
            errors.append(f'hq_art.{k} 要写成文字')
    return errors


HQ_CORE = '市场定位|定位|选品|素材|账号诊断|诊断|独立站|建站'


def hq_art_defaults(cfg):
    """选了 2027船长3D工作台：把公司卡映射成 theme.look_options.hq_art。
    公司名、口号、Logo 字、副标语、右侧统计默认跟着 company 和 kpis 走，不写进来（写了就以写的为准）；
    这里只写配色、跑一单用的商品名和 10 间房放哪个岗位。已经写了的不动；岗位删了，那间变空房间；新加的岗位自动进空房间。"""
    roles = [r for r in cfg.get('roles') or [] if r.get('id') and r.get('name')]
    ids = {r['id'] for r in roles}
    if len(roles) > 10:  # 楼里只有 10 间：先排五个核心岗位（市场定位、选品、素材、账号诊断、独立站），再排其余
        core = [r for r in roles if re.search(HQ_CORE, r['name'])]
        roles = core + [r for r in roles if r not in core]
    h = cfg.setdefault('theme', {}).setdefault('look_options', {}).setdefault('hq_art', {})
    h.setdefault('palette', 'captain')
    cat = str((cfg.get('company') or {}).get('category') or '').strip()
    h.setdefault('products', [f'{cat}新品', f'{cat}爆款候选', f'{cat}老客复购'] if cat else ['一件新品', '爆款候选', '老客复购'])
    if isinstance(h.get('rooms'), list):
        if not all(isinstance(x, dict) and str(x.get('slot')) in HQ_SLOTS for x in h['rooms']):
            return h  # 写错的地方留给配置检查报出来
        rooms = {str(x.get('slot')): x for x in h['rooms']}
        for x in rooms.values():
            if x.get('role') and x['role'] not in ids:
                print(f'提醒：3D 楼 {x["slot"]} 号房原来放的岗位「{x["role"]}」已经不在 roles 里，这间先空着（新加的岗位会自动补进空房间）')
                x['role'] = None
        placed = {x.get('role') for x in rooms.values()}
        free = [s for s in HQ_ROUTE + ['12', '07', '08', '06'] if not (rooms.get(s) or {}).get('role')]
        for r in roles:
            if r['id'] not in placed and free:
                s = free.pop(0)
                rooms.setdefault(s, {'slot': s})['role'] = r['id']
        h['rooms'] = [rooms.get(s, {'slot': s, 'role': None}) for s in HQ_SLOTS]
        return h
    place, used = {}, set()
    if len(roles) > 10:
        chief0 = next((r for r in roles if re.match(r'(chief|boss|hub|lead|coordinator)', r['id']) or re.search('统筹|总入口|总控|调度|总助|助理', r['name'])), None)
        core = [r for r in roles if re.search(HQ_CORE, r['name'])][:5]
        rest = [r for r in roles if r not in core and r is not chief0]
        roles = (core + ([chief0] if chief0 else []) + rest)[:10]
    for r in roles:  # 有对应船长模块的岗位，先放进那位大师原来的房间（近景照原样）
        slot = next((s for s, sk in HQ_SLOT_SKILL.items() if sk == (r.get('executor') or {}).get('skill')), None)
        if slot and slot not in place:
            place[slot] = r['id']; used.add(r['id'])
    chief = next((r for r in roles if r['id'] not in used and (re.match(r'(chief|boss|hub|lead|coordinator)', r['id']) or re.search('统筹|总入口|总控|调度|总助|助理', r['name']))), None)
    if chief and '06' not in place:
        place['06'] = chief['id']; used.add(chief['id'])
    free = [s for s in HQ_ROUTE + ['12', '07', '08', '06'] if s not in place]
    for r in [r for r in roles if r['id'] not in used]:
        if not free:
            break
        place[free.pop(0)] = r['id']; used.add(r['id'])
    k = 0
    h['rooms'] = []
    for s in HQ_SLOTS:
        if s in place:
            k += 1
            h['rooms'].append({'slot': s, 'role': place[s], 'no': f'{k:02d}'})
        else:
            h['rooms'].append({'slot': s, 'role': None})
    return h


def hq_art_card(cfg):
    """读回给老板看的 3D 房间表（一行一间）。"""
    h = ((cfg.get('theme') or {}).get('look_options') or {}).get('hq_art') or {}
    names = {r.get('id'): r.get('name') for r in cfg.get('roles') or []}
    rows = []
    for x in h.get('rooms') or []:
        where = HQ_SLOT_WHERE.get(str(x.get('slot')), '')
        rows.append(f"  {x.get('no') or '--'} {x.get('name') or names.get(x.get('role')) or '空房间 · 待招聘'}（{where}）")
    placed = {x.get('role') for x in h.get('rooms') or []}
    extra = [r.get('name') for r in cfg.get('roles') or [] if r.get('id') not in placed]
    if extra:
        rows.append(f"  另有 {len(extra)} 个岗位没进楼（3D 最多 10 间房，派活看板里照常干活）：{'、'.join(extra)}")
    return rows


COUNTRY_ZH = {'MY': '马来西亚', 'TH': '泰国', 'PH': '菲律宾', 'VN': '越南', 'ID': '印尼', 'SG': '新加坡', 'US': '美国', 'CA': '加拿大',
              'GB': '英国', 'UK': '英国', 'DE': '德国', 'FR': '法国', 'IT': '意大利', 'ES': '西班牙', 'PL': '波兰', 'JP': '日本',
              'KR': '韩国', 'MX': '墨西哥', 'BR': '巴西', 'AU': '澳大利亚', 'SA': '沙特', 'AE': '阿联酋'}


def fill_placeholders(cfg):
    """模板里的 {市场} {品类} 按公司卡的 company.markets 和 company.category 换掉；没填就用不带地名品类的说法。"""
    co = cfg.get('company') or {}
    mk = [COUNTRY_ZH.get(str(m).upper(), str(m)) for m in (co.get('markets') or []) if str(m).strip()]
    market = '、'.join(mk[:3]) if mk else '目标市场'
    cat = str(co.get('category') or '').strip() or '主推'

    def walk(v):
        if isinstance(v, str):
            return v.replace('{市场}', market).replace('{品类}', cat)
        if isinstance(v, list):
            return [walk(x) for x in v]
        if isinstance(v, dict):
            return {k: walk(x) for k, x in v.items()}
        return v
    return walk(cfg)


OPEN_NOTE_3D = '''{name} · 打开说明（首页：2027船长3D工作台）

1. 怎么打开：回到这个文件夹，双击「启动工作台」——Mac 双击 启动工作台.command，Windows 双击 启动工作台.bat。
   浏览器会自动打开 3D 总部；启动时弹出的小窗口别关，关了页面就停。
   直接双击 index.html 只会看到一句提示（浏览器不让 3D 画面读图和模型），照提示回来双击「启动工作台」就行。
   Mac 第一次双击如果提示“无法打开”：右键 启动工作台.command → 打开 → 再点“打开”。
2. 怎么用：点任意一间房看这个岗位 → 点“派活”说一句话 → 点“跑一单”看任务卡走完全程。右上角“全屏”适合投屏。
3. 全部岗位和数字在右上角的“派活看板”里。现在是模拟数据，画面上标着“模拟”。

改公司名、岗位、颜色：直接回对话跟 Claude 说（它会改 company.json，再用生成器更新）。
'''

OPEN_NOTE_PIXEL = '''{name} · 打开说明（首页：船长OPC超级个体）

1. 怎么打开：回到这个文件夹，双击「启动工作台」（Mac 双击 启动工作台.command，Windows 双击 启动工作台.bat）；
   只看画面时直接双击 index.html 也行（用 Chrome 或 Edge）。
2. 怎么用：点右上角“派活看板”，在底部输入框说一句话{example}，按回车。右上角“全屏”适合投屏。
3. 现在是模拟数据，画面上标着“模拟”。接真实数据以后，一定要用「启动工作台」打开，启动窗口别关。

改公司名、岗位、颜色：直接回对话跟 Claude 说（它会改 company.json，再用生成器更新）。
'''


def copy_tree(src, dst):
    if dst.exists():
        shutil.rmtree(dst)
    shutil.copytree(src, dst, ignore=shutil.ignore_patterns('.DS_Store', '__pycache__'))


def build(cfg, parts, used, out, update):
    out.mkdir(parents=True, exist_ok=True)
    if any(out.iterdir()) and not update:
        sys.exit(f'目标文件夹不是空的：{out}\n已有工作台请加 --update（会保留 data/live.json、vendor/ 和连接配置）。')
    for name in ('core', 'sources', 'connectors'):
        if (STARTER / name).is_dir():
            if update and name == 'connectors' and (out / name).exists():
                for f in (STARTER / name).iterdir():
                    if (out / name / f.name).exists() or f.name in ('.DS_Store', '__pycache__'):
                        continue
                    if f.is_file():
                        shutil.copy2(f, out / name / f.name)
                    elif f.is_dir():
                        copy_tree(f, out / name / f.name)
                continue
            copy_tree(STARTER / name, out / name)
    for f in STARTER.iterdir():
        if f.is_file() and f.name not in ('index.html', 'gallery.html') and f.name != '.DS_Store':
            shutil.copy2(f, out / f.name)
    for f in out.iterdir():  # 双击就能跑：启动脚本要有执行权限
        if f.suffix in ('.command', '.sh'):
            f.chmod(0o755)
    nm = (cfg.get('company') or {}).get('name') or 'OPC 工作台'
    presets = (cfg.get('commands') or {}).get('presets') or []
    ex = f'，比如“{presets[0]}”' if presets else ''
    note = OPEN_NOTE_3D if (cfg.get('theme') or {}).get('look') == 'hq-art' else OPEN_NOTE_PIXEL
    (out / '打开说明.txt').write_text(note.replace('{name}', nm).replace('{example}', ex), encoding='utf-8')
    (out / 'data').mkdir(exist_ok=True)
    (out / 'data' / 'company.js').write_text(
        'window.WB_COMPANY = ' + json.dumps(cfg, ensure_ascii=False, indent=2) + ';\n', encoding='utf-8')
    (out / 'company.json').write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    if REFERENCES.is_dir():
        copy_tree(REFERENCES, out / '给AI看的说明')
        for src, dst in EXTRA_NOTES:
            if (SKILLS_DIR / src).is_file():
                (out / '给AI看的说明' / dst).parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(SKILLS_DIR / src, out / '给AI看的说明' / dst)
        # 源码里跨模块的链接，在工作台里这些文件都平铺在同一个文件夹：改回同目录链接
        for md in (out / '给AI看的说明').glob('*.md'):
            text = md.read_text(encoding='utf-8')
            fixed = text.replace('../../cap-tiktok-workbench/references/', '').replace('../../cap-tiktok-connect/references/', '')
            if fixed != text:
                md.write_text(fixed, encoding='utf-8')
    if not (out / 'CLAUDE.md').exists():
        (out / 'CLAUDE.md').write_text(
            '# 给 Claude 的说明\n\n本文件夹的规矩写在 AGENTS.md（Codex、Cursor 等工具也读它），先读它：\n\n@AGENTS.md\n\n'
            '## 老板自己的长期要求\n\n（写在这里；生成器更新工作台时不会覆盖本文件。）\n', encoding='utf-8')
    if not (out / '.gitignore').exists():  # 钥匙文件只留在本机：老板以后用 git 管这个文件夹时不会被带上去
        (out / '.gitignore').write_text(
            '# 钥匙和授权只留在这台电脑上，不进 git、不上传\nconnectors/local_config.json\n', encoding='utf-8')
    if (out / 'parts').exists():
        shutil.rmtree(out / 'parts')
    notices = ['第三方与来源说明（由 new_workbench.py 生成）\n']
    for pid in used:
        meta = parts[pid]
        if meta.get('_custom'):
            notices.append(f'{pid}（{meta.get("name", pid)}，老板自己的零件，在 custom/parts/）\n  来源：{meta.get("source", "未登记")}\n  许可：{meta.get("license", "未登记")}\n')
            continue
        copy_tree(meta['_dir'], out / 'parts' / pid)
        notices.append(f'{pid}（{meta.get("name", pid)}）\n  来源：{meta.get("source", "未登记")}\n  许可：{meta.get("license", "未登记")}\n')
    look = (cfg.get('theme') or {}).get('look')
    look_entry = None
    if look in LOOKS:
        shown = look if (LOOKS_DIR / look).is_dir() else FALLBACK_LOOK
        if shown != look:
            print(f'提醒：{LOOKS[look]} 的画面文件还没装进技能（缺 assets/looks/{look}/）。这次先用 {LOOKS[shown]} 当首页生成，'
                  f'配置里已经记下选的是 {LOOKS[look]}；画面装好后用 --update 再生成一次就会换上。')
        look_entry = add_look(out, shown)
        if look_entry:
            notices.append(f'{shown}（{LOOKS[shown]}，首页画面）\n  来源和许可见 {shown}/ 文件夹里的 NOTICE 和 LICENSE\n')
    for key in LOOKS:  # 换了画面：生成器放进来的另一个画面文件夹一起拿掉
        if (look_entry is None or not look_entry.startswith(key + '/')) and (out / key).is_dir():
            shutil.rmtree(out / key)
    vendor = out / 'vendor'
    if vendor.is_dir():
        notices.append('\nvendor/ 下的第三方代码见各自的许可证文件。\n')
    (out / 'THIRD_PARTY_NOTICES.txt').write_text('\n'.join(notices), encoding='utf-8')
    tags = '\n'.join(f'  <script src="{"custom/parts" if parts[pid].get("_custom") else "parts"}/{pid}/part.js"></script>'
                     for pid in used)
    css_tag = '  <link rel="stylesheet" href="custom/custom.css" />\n' if (out / 'custom' / 'custom.css').is_file() else ''
    js_tag = '  <script src="custom/custom.js"></script>\n' if (out / 'custom' / 'custom.js').is_file() else ''
    title = (cfg.get('company') or {}).get('name', 'OPC').replace('<', '')
    for page in ('index.html', 'gallery.html'):
        html = (STARTER / page).read_text(encoding='utf-8')
        html = re.sub(r'<!-- PARTS:BEGIN -->.*?<!-- PARTS:END -->',
                      '<!-- PARTS:BEGIN -->\n' + tags + '\n  <!-- PARTS:END -->', html, flags=re.S)
        html = re.sub(r'<!-- CUSTOM-CSS:BEGIN -->.*?<!-- CUSTOM-CSS:END -->',
                      '<!-- CUSTOM-CSS:BEGIN -->\n' + css_tag + '  <!-- CUSTOM-CSS:END -->', html, flags=re.S)
        html = re.sub(r'<!-- CUSTOM-JS:BEGIN -->.*?<!-- CUSTOM-JS:END -->',
                      '<!-- CUSTOM-JS:BEGIN -->\n' + js_tag + '  <!-- CUSTOM-JS:END -->', html, flags=re.S)
        html = html.replace('<title>OPC 工作台</title>', '<title>' + title + ' · OPC 工作台</title>')
        look_tag = ''
        if page == 'index.html' and look_entry:
            # 首页跳到开场选的画面；看图挑选页的小预览（?preview=1）和想看原来外壳的（?shell=1）不跳
            look_tag = ('  <script>(function () { var q = location.search; if (/[?&](preview|shell)=/.test(q)) return; '
                        f'if (location.protocol === "file:" && {json.dumps(look_entry.startswith("hq-art/"))}) return; '
                        f'location.replace({json.dumps(look_entry)} + q); }})();</script>\n')
        html = re.sub(r'<!-- LOOK:BEGIN -->.*?<!-- LOOK:END -->',
                      lambda m: '<!-- LOOK:BEGIN -->\n' + look_tag + '  <!-- LOOK:END -->', html, flags=re.S)
        (out / page).write_text(html, encoding='utf-8')
    return out / 'index.html'


def add_look(out, key):
    """把开场选的画面（assets/looks/<key>/）带进工作台的 <key>/，返回首页入口的相对地址；文件夹里没有网页就返回 None。"""
    src = LOOKS_DIR / key
    if not src.is_dir():
        print(f'提醒：缺 assets/looks/{key}/，{LOOKS.get(key, key)} 先不当首页；首页照常是工作台外壳。')
        return None
    copy_tree(src, out / key)
    entry = out / key / 'index.html'
    if key == 'hq-art' and entry.is_file():  # 3D 画面读工作台的公司配置（技能里的原样文件夹不读，所以和老板原版一样）
        html = entry.read_text(encoding='utf-8')
        html = html.replace('<!-- COMPANY:BEGIN --><!-- COMPANY:END -->',
                            '<!-- COMPANY:BEGIN --><script src="../data/company.js"></script><!-- COMPANY:END -->')
        entry.write_text(html, encoding='utf-8')
    if not entry.is_file():
        pages = sorted((out / key).glob('*.html'))
        if not pages:
            print(f'提醒：assets/looks/{key}/ 里没有网页，{LOOKS.get(key, key)} 先不当首页；首页照常是工作台外壳。')
            return None
        entry = pages[0]
    return entry.relative_to(out).as_posix()


def apply_look(cfg, look):
    """开场二选一的结果写进配置 theme.look。首页是像素整页画面（船长OPC超级个体，或 3D 没装好时的兜底）时，
    外壳里的首页大画面固定用像素办公室零件，背景、动感、庆祝、开场按“温暖有人味”配。"""
    theme = cfg.setdefault('theme', {})
    switching = theme.get('look') != look
    theme['look'] = look
    if look == 'hq-art':
        hq_art_defaults(cfg)
    if look == 'opc-pixel' or (look == 'hq-art' and not (LOOKS_DIR / 'hq-art').is_dir()):
        if theme.get('main_scene') != 'pixel-office':
            theme['main_scene'] = 'pixel-office'
            switching = True
        if switching:
            theme.update({k: (list(v) if isinstance(v, list) else v) for k, v in PIXEL_OFFICE_THEME.items()})
            if theme.get('palette') not in PIXEL_OFFICE_PALETTES:
                theme['palette'] = PIXEL_OFFICE_PALETTES[0]


def main():
    ap = argparse.ArgumentParser(description='拼装 OPC 工作台')
    ap.add_argument('--company', help='公司配置 JSON 文件')
    ap.add_argument('--out', help='输出的工作台文件夹')
    ap.add_argument('--check', action='store_true', help='只检查配置，不生成')
    ap.add_argument('--update', action='store_true', help='更新已有工作台')
    ap.add_argument('--gallery', action='store_true', help='装上全部零件，生成风格画廊 gallery.html')
    ap.add_argument('--list-parts', action='store_true')
    ap.add_argument('--template', help='用行业示范模板代替 --company（tiktok-shop / shopify / amazon / factory）')
    ap.add_argument('--list-templates', action='store_true')
    ap.add_argument('--name', help='第 1 步“名字上墙”：用老板公司的名字替换配置里的名字（Logo 字默认取第一个字）')
    ap.add_argument('--mark', help='Logo 上的一个字（可选，默认取名字的第一个字）')
    ap.add_argument('--category', help='主要卖哪类货（定位卡的“品类”，写进 company.category，替换模板里的 {品类}）')
    ap.add_argument('--markets', help='卖到哪些地方，国家代码用逗号隔开，如 US 或 MY,TH（写进 company.markets，替换模板里的 {市场}）')
    ap.add_argument('--look', choices=sorted(LOOKS), help='开场二选一定下的画面：hq-art（2027船长3D工作台）或 opc-pixel（船长OPC超级个体）')
    ap.add_argument('--list-looks', action='store_true', help='列出开场能选的两种画面和效果图在不在')
    a = ap.parse_args()
    parts = load_parts(Path(a.out).expanduser().resolve() / 'custom' / 'parts' if a.out else None)
    if a.list_parts:
        for pid, m in parts.items():
            print(f'{pid:14} {m.get("name", ""):8} {m.get("kind", ""):6} 适合：{"、".join(m.get("best_for", []))}  风格：{"、".join(m.get("style", []))}')
        return
    if a.list_looks:
        for key, label in LOOKS.items():
            folder = '已装好' if (LOOKS_DIR / key).is_dir() else '画面文件还没装好'
            pic = LOOKS_DIR / f'preview-{key}.jpg'
            print(f'{key:13} {label}  {folder}  效果图：{pic if pic.is_file() else "还没有"}')
        print(f'并排挑选页：{LOOKS_DIR / "choose.html"}')
        return
    if a.list_templates:
        for t in sorted(TEMPLATES.glob('*.json')):
            d = json.loads(t.read_text(encoding='utf-8'))
            print(f'{t.stem:12} {d["company"]["name"]}  {len(d["roles"])} 个岗位  主场景 {d["theme"]["main_scene"]}  配色 {d["theme"]["palette"]}')
        return
    if a.template:
        src = TEMPLATES / f'{a.template}.json'
        if not src.is_file():
            sys.exit(f'没有模板 {a.template}，可选：' + '、'.join(t.stem for t in sorted(TEMPLATES.glob('*.json'))))
        a.company = str(src)
    if not a.company:
        ap.error('需要 --company 或 --template')
    try:
        cfg = json.loads(Path(a.company).expanduser().read_text(encoding='utf-8'))
    except (OSError, ValueError) as e:
        sys.exit(f'读不了公司配置：{e}')
    if a.name is not None:
        nm = ' '.join(a.name.split())[:40]
        if not nm:
            sys.exit('--name 不能是空的')
        co = cfg.setdefault('company', {})
        co['name'] = nm
        co['mark'] = (a.mark or '').strip()[:2] or nm[0]
    elif a.mark:
        cfg.setdefault('company', {})['mark'] = a.mark.strip()[:2]
    if a.category is not None and a.category.strip():
        cfg.setdefault('company', {})['category'] = ' '.join(a.category.split())[:20]
    if a.markets:
        cfg.setdefault('company', {})['markets'] = [m.strip().upper() for m in a.markets.split(',') if m.strip()]
    cfg = fill_placeholders(cfg)
    if a.look:
        apply_look(cfg, a.look)
    elif (cfg.get('theme') or {}).get('look') == 'hq-art':
        hq_art_defaults(cfg)
    errors, warns, used = check(cfg, parts, a.gallery)
    if a.gallery:
        used = sorted(parts)
    for w in warns:
        print('提醒：' + w)
    if errors:
        print('配置有问题，先改好再生成：')
        for e in errors:
            print('  - ' + e)
        sys.exit(1)
    print(f'配置检查通过：{len(cfg["roles"])} 个岗位，{len(cfg["kpis"])} 个数字，用到零件 {"、".join(used)}')
    if (cfg.get('theme') or {}).get('look') == 'hq-art':
        print('2027船长3D工作台的房间：')
        for row in hq_art_card(cfg):
            print(row)
    if a.check:
        return
    if not a.out:
        ap.error('需要 --out')
    index = build(cfg, parts, used, Path(a.out).expanduser().resolve(), a.update)
    print(f'已生成：{index}')
    look = (cfg.get('theme') or {}).get('look')
    if a.gallery and look in LOOKS:
        jumped = re.search(r'location\.replace\("([^"]+)"', index.read_text(encoding='utf-8'))
        shown = f'会跳到 {jumped.group(1)}' if jumped else '首页画面还没装好，现在打开的是工作台外壳'
        print(f'首页画面已定为 {LOOKS[look]}：打开 {index}（{shown}）给老板看；市场和岗位用 {index.parent / "pick.html"}?only=company 点选')
    elif a.gallery:
        print(f'风格画廊：{index.parent / "gallery.html"}（点“就用这个”会自动去 pick.html 挑配色；挑完老板回对话说“选好了”，问完市场和岗位就生成正式工作台）')
    live_on = bool((cfg.get('live') or {}).get('enabled')) or any((r.get('executor') or {}).get('connected') for r in cfg.get('roles', []))
    if (index.parent / 'hq-art').is_dir() and 'location.replace("hq-art/' in index.read_text(encoding='utf-8'):
        print('首页是 2027船长3D工作台：告诉老板回到文件夹双击「启动工作台」（Mac 启动工作台.command，Windows 启动工作台.bat）；双击 index.html 只会看到提示，打不开 3D 画面。')
    elif live_on:
        print('已打开数据插座或执行插座：要用 启动工作台 脚本打开（Mac 双击 启动工作台.command，Windows 双击 启动工作台.bat），双击 index.html 读不到数据。')
    else:
        print('双击「启动工作台」打开（双击 index.html 也行，模拟数据）；接真实接口后一定用 启动工作台。')


if __name__ == '__main__':
    main()
