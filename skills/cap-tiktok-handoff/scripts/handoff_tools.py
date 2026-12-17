#!/usr/bin/env python3
"""以防万一：盘点本机 AI 对话记录，给交接说明提供素材，并检查有没有会丢的东西。

只用 Python 标准库，不联网。默认只读；只有下面几处会写文件：
  scan / digest / memory 写到 --out 指定的位置；
  state 写交接文件夹里的状态文件；
  rules --install、retention --days 改用户自己的规矩文件和设置（技能说明要求先给用户看、点头后才跑）。
不删除任何文件。

  python3 handoff_tools.py where                      # 找交接文件夹、记录在哪
  python3 handoff_tools.py scan --out <清单.json> [--since 2026-12-01]
  python3 handoff_tools.py digest --inventory <清单.json> --out <文件夹> [--ids a,b] [--since ...]
  python3 handoff_tools.py memory --inventory <清单.json> --out <文件夹>
  python3 handoff_tools.py health [--notes <交接文件夹>]
  python3 handoff_tools.py secrets [--notes <交接文件夹>]
  python3 handoff_tools.py rules --target claude|codex [--install]
  python3 handoff_tools.py retention [--days 3650]
  python3 handoff_tools.py state [--notes <交接文件夹>] [--mark first|update|final|handover] [--expires 2027-01-31]
"""

import argparse
import collections
import json
import os
import re
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

HOME = Path.home()
HERE = Path(__file__).resolve().parent
RULES_FILE = HERE.parent / 'references' / 'standing-rules.md'
NOTE_NAMES = ('交接说明.md', '交接说明-Codex.md')
INDEX_NAME = '00-交接总表.md'
STATE_NAME = '.以防万一-状态.json'
DEFAULT_FOLDER = '以防万一-交接说明'
MARK_START = '<!-- 以防万一:规矩 开始 -->'
MARK_END = '<!-- 以防万一:规矩 结束 -->'
OLD_RULE_HEADINGS = ('项目进度随手记进交接说明', '成果存进项目文件夹')
MAX_LINE = 3_000_000
SECRET_PATTERNS = [
    re.compile(r'-----BEGIN [A-Z ]*PRIVATE KEY-----'),
    re.compile(r'\bsk-[A-Za-z0-9_-]{20,}'),
    re.compile(r'\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{16,}'),
    re.compile(r'\bgh[pousr]_[A-Za-z0-9]{30,}'),
    re.compile(r'\bAKIA[0-9A-Z]{16}\b'),
    re.compile(r'\bAIza[0-9A-Za-z_-]{35}\b'),
    re.compile(r'(?i)(?:api[_-]?key|secret|token|password|密码)\s*[:=：]\s*["\']?[A-Za-z0-9._\-]{16,}'),
]


# ---------- 位置 ----------

def claude_root():
    return Path(os.environ.get('CLAUDE_CONFIG_DIR') or HOME / '.claude')


def codex_root():
    return Path(os.environ.get('CODEX_HOME') or HOME / '.codex')


def app_support():
    """Claude 桌面 App 自己的资料夹（会话标题、隐藏临时区在这里）。"""
    if sys.platform == 'darwin':
        return HOME / 'Library' / 'Application Support' / 'Claude'
    if os.name == 'nt':
        return Path(os.environ.get('APPDATA') or HOME) / 'Claude'
    return HOME / '.config' / 'Claude'


def desktop():
    d = HOME / 'Desktop'
    return d if d.is_dir() else HOME


def find_notes(arg=None):
    if arg:
        return Path(arg).expanduser()
    base = desktop()
    for child in sorted(base.iterdir()) if base.is_dir() else []:
        if child.is_dir() and (child / INDEX_NAME).is_file():
            return child
    return base / DEFAULT_FOLDER


def human(n):
    for unit in ('B', 'KB', 'MB', 'GB', 'TB'):
        if n < 1024 or unit == 'TB':
            return f'{n:.0f}{unit}' if unit in ('B', 'KB') else f'{n:.1f}{unit}'
        n /= 1024


def du(path):
    total = 0
    for root, dirs, files in os.walk(path, followlinks=False):
        for f in files:
            try:
                total += os.lstat(os.path.join(root, f)).st_size
            except OSError:
                pass
    return total


def clip(text, n):
    text = (text or '').strip()
    return text if len(text) <= n else text[:n] + f' …[截断，原长 {len(text)} 字]'


def lines(path):
    with open(path, encoding='utf-8', errors='ignore') as fh:
        for line in fh:
            if len(line) > MAX_LINE:
                continue
            try:
                yield json.loads(line)
            except ValueError:
                continue


# ---------- 读对话记录 ----------

def desktop_titles():
    titles = {}
    for f in (app_support() / 'claude-code-sessions').glob('*/*/local_*.json'):
        try:
            d = json.loads(f.read_text(encoding='utf-8'))
        except (OSError, ValueError):
            continue
        if d.get('cliSessionId'):
            titles[d['cliSessionId']] = {
                'title': d.get('title') or '',
                'artifacts': [f"{a.get('title', '')} {a.get('url', '')}".strip()
                              for a in (d.get('publishedArtifacts') or []) if isinstance(a, dict)],
            }
    return titles


def text_of(content):
    if isinstance(content, str):
        return content
    out = []
    for x in content or []:
        if isinstance(x, dict) and x.get('type') in ('text', 'input_text', 'output_text'):
            out.append(x.get('text', ''))
    return ' '.join(out)


def is_noise(text):
    t = text.lstrip()
    return not t or t.startswith('<') or t.startswith('Caveat:')


def claude_sessions():
    titles = desktop_titles()
    for f in sorted((claude_root() / 'projects').glob('*/*.jsonl')):
        sid = f.stem
        rec = {'tool': 'claude', 'id': sid, 'path': str(f), 'size': f.stat().st_size,
               'cwd': '', 'first': '', 'last': '', 'n_user': 0, 'first_message': '',
               'summary': '', 'files': [], 'artifacts': []}
        cwds, files = collections.Counter(), []
        for o in lines(f):
            t = o.get('timestamp')
            if t:
                rec['first'] = rec['first'] or t
                rec['last'] = t
            if o.get('cwd'):
                cwds[o['cwd']] += 1
            if o.get('type') == 'summary':
                rec['summary'] = o.get('summary', '')
            msg = o.get('message') or {}
            content = msg.get('content')
            if o.get('type') == 'user' and not o.get('isMeta') and not o.get('isSidechain'):
                text = text_of(content)
                if not is_noise(text):
                    rec['n_user'] += 1
                    rec['first_message'] = rec['first_message'] or clip(text.replace('\n', ' '), 80)
            if o.get('type') == 'assistant' and isinstance(content, list):
                for x in content:
                    if x.get('type') != 'tool_use':
                        continue
                    name, inp = x.get('name', ''), x.get('input') or {}
                    if name in ('Write', 'Edit', 'MultiEdit', 'NotebookEdit') and inp.get('file_path'):
                        files.append(inp['file_path'])
                    elif 'publish' in name and inp.get('title'):
                        rec['artifacts'].append(inp['title'])
        rec['cwd'] = cwds.most_common(1)[0][0] if cwds else ''
        rec['files'] = sorted(set(files))[:300]
        meta = titles.get(sid, {})
        rec['title'] = meta.get('title') or rec['summary'] or rec['first_message']
        rec['artifacts'] = sorted(set(rec['artifacts']) | set(meta.get('artifacts', [])))
        yield rec


PATCH_FILE = re.compile(r'^\*\*\* (?:Add|Update|Delete) File: (.+)$', re.M)


def codex_sessions():
    root = codex_root()
    paths = sorted(list((root / 'sessions').rglob('*.jsonl')) + list((root / 'archived_sessions').rglob('*.jsonl')))
    for f in paths:
        rec = {'tool': 'codex', 'id': f.stem, 'path': str(f), 'size': f.stat().st_size,
               'cwd': '', 'first': '', 'last': '', 'n_user': 0, 'first_message': '',
               'summary': '', 'files': [], 'artifacts': [], 'title': ''}
        files = []
        for o in lines(f):
            t = o.get('timestamp')
            if t:
                rec['first'] = rec['first'] or t
                rec['last'] = t
            p = o.get('payload') if isinstance(o.get('payload'), dict) else {}
            if o.get('type') == 'session_meta':
                rec['id'] = p.get('id') or rec['id']
                rec['cwd'] = p.get('cwd') or rec['cwd']
            elif o.get('type') == 'turn_context' and p.get('cwd'):
                rec['cwd'] = p['cwd']
            elif o.get('type') == 'response_item' and p.get('type') == 'message' and p.get('role') == 'user':
                text = text_of(p.get('content'))
                if not is_noise(text):
                    rec['n_user'] += 1
                    rec['first_message'] = rec['first_message'] or clip(text.replace('\n', ' '), 80)
            elif o.get('type') == 'response_item' and p.get('type') in ('function_call', 'custom_tool_call'):
                args = p.get('arguments') or p.get('input') or ''
                files += PATCH_FILE.findall(args if isinstance(args, str) else json.dumps(args, ensure_ascii=False))
        rec['files'] = sorted(set(files))[:300]
        rec['title'] = rec['first_message']
        yield rec


def all_sessions(tool='all'):
    if tool in ('all', 'claude'):
        yield from claude_sessions()
    if tool in ('all', 'codex'):
        yield from codex_sessions()


# ---------- 命令 ----------

def cmd_where(_):
    notes = find_notes()
    info = {
        '交接文件夹': str(notes), '交接文件夹已存在': notes.is_dir(),
        'Claude 对话记录': str(claude_root() / 'projects'),
        'Codex 对话记录': str(codex_root() / 'sessions'),
        'Claude App 资料夹': str(app_support()),
        'Claude 规矩文件': str(claude_root() / 'CLAUDE.md'),
        'Codex 规矩文件': str(codex_root() / 'AGENTS.md'),
    }
    print(json.dumps(info, ensure_ascii=False, indent=2))


def cmd_scan(a):
    rows = [r for r in all_sessions(a.tool) if not a.since or r['last'][:10] >= a.since]
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    Path(a.out).write_text(json.dumps(rows, ensure_ascii=False), encoding='utf-8')
    by_cwd = collections.Counter(r['cwd'] for r in rows)
    print(f'共 {len(rows)} 段对话（Claude {sum(r["tool"] == "claude" for r in rows)}，'
          f'Codex {sum(r["tool"] == "codex" for r in rows)}），清单写到 {a.out}')
    for cwd, n in by_cwd.most_common(40):
        print(f'  {n:>3}  {cwd or "（没记工作文件夹）"}')


def cmd_digest(a):
    rows = json.loads(Path(a.inventory).read_text(encoding='utf-8'))
    ids = set(filter(None, (a.ids or '').split(',')))
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    done = 0
    for r in rows:
        if ids and r['id'] not in ids and r['id'][:8] not in ids:
            continue
        if a.since and r['last'][:10] < a.since:
            continue
        body = [f"# 对话 {r['id']}（{r['tool']}）", f"标题：{r['title']}", f"工作文件夹：{r['cwd']}",
                f"时间：{r['first'][:16]} → {r['last'][:16]}", f"发布过的网页：{r['artifacts']}",
                '改过/写过的文件：'] + [f'- {p}' for p in r['files']] + ['']
        body += list(digest_lines(r))
        (out / f"{r['id']}.md").write_text('\n'.join(body), encoding='utf-8')
        done += 1
    print(f'写了 {done} 份对话摘要到 {out}')


def digest_lines(r):
    for o in lines(r['path']):
        t = (o.get('timestamp') or '')[:16]
        if r['tool'] == 'claude':
            if o.get('isSidechain'):
                continue
            if o.get('type') == 'summary':
                yield f"\n[上下文压缩摘要] {clip(o.get('summary', ''), 3000)}"
                continue
            msg = o.get('message') or {}
            content = msg.get('content')
            if o.get('type') == 'user' and not o.get('isMeta'):
                text = text_of(content)
                if text.strip():
                    yield f"\n## 用户 {t}\n{clip(text, 6000 if 'continued from a previous' in text else 2500)}"
            elif o.get('type') == 'assistant' and isinstance(content, list):
                for x in content:
                    if x.get('type') == 'text' and x.get('text', '').strip():
                        yield f"\n### AI {t}\n{clip(x['text'], 1800)}"
                    elif x.get('type') == 'tool_use':
                        yield from tool_line(x.get('name', ''), x.get('input') or {})
        else:
            p = o.get('payload') if isinstance(o.get('payload'), dict) else {}
            if o.get('type') == 'response_item' and p.get('type') == 'message':
                text = text_of(p.get('content'))
                if p.get('role') == 'user' and not is_noise(text):
                    yield f"\n## 用户 {t}\n{clip(text, 2500)}"
                elif p.get('role') == 'assistant' and text.strip():
                    yield f"\n### AI {t}\n{clip(text, 1800)}"
            elif o.get('type') == 'response_item' and p.get('type') in ('function_call', 'custom_tool_call'):
                args = p.get('arguments') or p.get('input') or ''
                args = args if isinstance(args, str) else json.dumps(args, ensure_ascii=False)
                for f in PATCH_FILE.findall(args):
                    yield f'- [改文件] {f}'
                if not PATCH_FILE.search(args):
                    yield f"- [{p.get('name', '工具')}] {clip(args.replace(chr(10), ' '), 160)}"


def tool_line(name, inp):
    if name in ('Write', 'Edit', 'MultiEdit', 'NotebookEdit'):
        yield f"- [改文件] {inp.get('file_path')}"
    elif name == 'Bash':
        yield f"- [命令] {clip(inp.get('description') or inp.get('command', ''), 160)}"
    elif inp.get('items') and 'plan' in name:
        yield '- [任务清单] ' + ' / '.join(f"{i.get('content')}({i.get('status')})" for i in inp['items'] if isinstance(i, dict))
    elif inp.get('todos'):
        yield '- [待办] ' + ' / '.join(f"{i.get('content')}({i.get('status')})" for i in inp['todos'] if isinstance(i, dict))
    elif 'wrap_up' in name:
        yield f"- [收尾小结] {inp.get('recap', '')} 待定：{inp.get('ask', '')}"
    elif 'publish' in name:
        yield f"- [发布网页] {inp.get('title', '')}"
    elif name in ('Agent', 'Task'):
        yield f"- [派助手] {inp.get('description', '')}"


def encode(path):
    return ''.join(c if (c.isascii() and c.isalnum()) or c == '-' else '-' for c in path)


def cmd_memory(a):
    names = {}
    if a.inventory:
        for r in json.loads(Path(a.inventory).read_text(encoding='utf-8')):
            if r['tool'] == 'claude' and r['cwd']:
                names.setdefault(encode(r['cwd']), Path(r['cwd']).name)
    out = Path(a.out)
    copied = 0
    for mem in sorted((claude_root() / 'projects').glob('*/memory')):
        files = list(mem.glob('*.md'))
        if not files:
            continue
        key = mem.parent.name
        label = names.get(key) or key.strip('-')[-40:]
        if 'scratch-workspaces' in key:
            label = '临时区-' + label
        target = out / re.sub(r'[\\/:*?"<>|]', '_', label)[:60]
        target.mkdir(parents=True, exist_ok=True)
        for f in files:
            shutil.copy2(f, target / f.name)
            copied += 1
    print(f'复制了 {copied} 条长期记忆到 {out}')


def note_texts(notes):
    texts = []
    if notes.is_dir():
        texts += [p.read_text(encoding='utf-8', errors='ignore') for p in notes.rglob('*.md')]
    return '\n'.join(texts)


def project_note(cwd):
    if not cwd:
        return None
    for name in NOTE_NAMES:
        p = Path(cwd) / name
        if p.is_file():
            return p
    return None


def scan_secrets(paths):
    hits = []
    for p in paths:
        try:
            text = p.read_text(encoding='utf-8', errors='ignore')
        except OSError:
            continue
        for pat in SECRET_PATTERNS:
            for m in pat.finditer(text):
                hits.append(f'{p}: …{m.group(0)[:6]}***')
    return hits


def note_files(notes, rows=()):
    files = list(notes.rglob('*.md')) if notes.is_dir() else []
    files = [f for f in files if '老板的长期记忆' not in f.parts and '长期记忆' not in f.parts]
    for r in rows:
        n = project_note(r['cwd'])
        if n:
            files.append(n)
    return sorted(set(files))


def read_state(notes):
    p = notes / STATE_NAME
    try:
        return json.loads(p.read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return {}


def has_rules(path):
    try:
        text = path.read_text(encoding='utf-8')
    except OSError:
        return False
    return MARK_START in text or all(h in text for h in OLD_RULE_HEADINGS)


def cmd_health(a):
    notes = find_notes(a.notes)
    rows = list(all_sessions())
    state = read_state(notes)
    report = collections.OrderedDict()
    usage = shutil.disk_usage(HOME)
    report['硬盘'] = f'剩 {human(usage.free)} / 共 {human(usage.total)}（已用 {usage.used * 100 // usage.total}%）'
    if usage.free < 15 * 1024 ** 3:
        report['硬盘'] += '  ⚠️ 不到 15GB，先清缓存再做完整备份'
    try:
        settings = json.loads((claude_root() / 'settings.json').read_text(encoding='utf-8'))
    except (OSError, ValueError):
        settings = {}
    days = settings.get('cleanupPeriodDays')
    report['Claude 对话保留'] = f'{days} 天' if days else '⚠️ 没设，Claude Code 默认会定期删旧对话（约 30 天）'
    report['对话总数'] = f'Claude {sum(r["tool"] == "claude" for r in rows)} 段，Codex {sum(r["tool"] == "codex" for r in rows)} 段'
    report['交接文件夹'] = f'{notes}（{"有" if notes.is_dir() else "还没有"}）'
    report['上次整理'] = state.get('last_run') or '还没整理过'
    report['规矩'] = {
        'Claude': '已装' if has_rules(claude_root() / 'CLAUDE.md') else '没装',
        'Codex': '已装' if has_rules(codex_root() / 'AGENTS.md') else '没装',
    }
    if state.get('expires'):
        report['会员到期日'] = state['expires']
    known = note_texts(notes)
    missing = [r for r in rows if r['n_user'] >= 2 and r['id'] not in known and r['id'][:8] not in known
               and not project_note(r['cwd'])]
    report['没进交接说明的对话'] = [f"{r['last'][:10]} {r['id'][:8]} {clip(r['title'], 30)} @ {r['cwd']}" for r in
                             sorted(missing, key=lambda r: r['last'])][-40:]
    stale = []
    latest = {}
    for r in rows:
        if r['cwd'] and r['last'] > latest.get(r['cwd'], ''):
            latest[r['cwd']] = r['last']
    for cwd, last in latest.items():
        n = project_note(cwd)
        if n:
            mtime = datetime.fromtimestamp(n.stat().st_mtime, timezone.utc).isoformat()
            if last[:19] > mtime[:19]:
                stale.append(f'{n}（对话最后 {last[:10]}，说明最后改 {mtime[:10]}）')
    report['交接说明落后于对话的项目'] = stale
    hidden = []
    scratch = app_support() / 'scratch-workspaces'
    for d in sorted(scratch.glob('*/*/*')) if scratch.is_dir() else []:
        if d.is_dir() and not d.is_symlink():
            size = du(d)
            if size > 0:
                hidden.append(f'{human(size):>8}  {d}')
    side = app_support() / 'side-session-notes'
    for d in sorted(side.glob('*')) if side.is_dir() else []:
        if d.is_dir() and du(d) > 0:
            hidden.append(f'{human(du(d)):>8}  {d}')
    report['只在 Claude 隐藏文件夹里的东西'] = hidden
    report['交接说明里像钥匙的字'] = scan_secrets(note_files(notes, rows))
    offsite = str(notes).find('Mobile Documents') >= 0 or state.get('offsite')
    report['电脑以外的备份'] = '有' if offsite else '⚠️ 还没有：东西都只在这台电脑上，电脑坏了就全没了'
    print(json.dumps(report, ensure_ascii=False, indent=2))


def cmd_secrets(a):
    notes = find_notes(a.notes)
    rows = list(all_sessions()) if a.projects else []
    hits = scan_secrets(note_files(notes, rows))
    print('\n'.join(hits) if hits else '没发现像钥匙、密码的字。')
    return 1 if hits else 0


def rules_block():
    text = RULES_FILE.read_text(encoding='utf-8')
    m = re.search(re.escape(MARK_START) + r'.*?' + re.escape(MARK_END), text, re.S)
    if not m:
        sys.exit('规矩文件里找不到标记，停下。')
    return m.group(0)


def cmd_rules(a):
    target = claude_root() / 'CLAUDE.md' if a.target == 'claude' else codex_root() / 'AGENTS.md'
    block = rules_block()
    if not a.install:
        print(f'目标文件：{target}\n要写进去的内容：\n\n{block}')
        return
    old = target.read_text(encoding='utf-8') if target.is_file() else ''
    if MARK_START in old:
        new = re.sub(re.escape(MARK_START) + r'.*?' + re.escape(MARK_END), lambda _: block, old, flags=re.S)
        action = '换成新版'
    elif all(h in old for h in OLD_RULE_HEADINGS):
        print(f'{target} 里已经有同样意思的规矩（没带标记），没动。')
        return
    else:
        new = old.rstrip('\n') + '\n\n' + block + '\n'
        action = '加在末尾'
    if new == old:
        print(f'{target} 里的规矩已是最新。')
        return
    target.parent.mkdir(parents=True, exist_ok=True)
    backup = ''
    if target.is_file():
        shutil.copy2(target, target.with_name(target.name + '.以防万一备份'))
        backup = f'（原文件备份为 {target.name}.以防万一备份）'
    else:
        action = '新建'
    target.write_text(new, encoding='utf-8')
    print(f'已{action}：{target}{backup}')


def cmd_retention(a):
    p = claude_root() / 'settings.json'
    try:
        data = json.loads(p.read_text(encoding='utf-8'))
    except OSError:
        data = {}
    except ValueError:
        sys.exit(f'{p} 不是标准 JSON，没改。请手动检查。')
    if a.days is None:
        print(f"现在：{data.get('cleanupPeriodDays', '没设（默认会定期删旧对话）')}")
        return
    data['cleanupPeriodDays'] = a.days
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'已设：Claude Code 对话记录保留 {a.days} 天（{p}）')


def cmd_state(a):
    notes = find_notes(a.notes)
    state = read_state(notes)
    if a.mark:
        now = datetime.now().astimezone().isoformat(timespec='minutes')
        state['last_run'] = now
        state.setdefault('runs', []).append({'kind': a.mark, 'at': now})
        state['runs'] = state['runs'][-50:]
        if a.mark in ('first', 'handover'):
            state.setdefault('activated_at', now)
    if a.expires:
        state['expires'] = a.expires
    if a.offsite is not None:
        state['offsite'] = a.offsite
    if a.mark or a.expires or a.offsite is not None:
        notes.mkdir(parents=True, exist_ok=True)
        (notes / STATE_NAME).write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({'交接文件夹': str(notes), **state}, ensure_ascii=False, indent=2))


def main():
    ap = argparse.ArgumentParser(description='以防万一：盘点对话记录、检查会丢的东西')
    sub = ap.add_subparsers(dest='cmd', required=True)
    sub.add_parser('where')
    p = sub.add_parser('scan')
    p.add_argument('--out', required=True)
    p.add_argument('--since')
    p.add_argument('--tool', choices=('all', 'claude', 'codex'), default='all')
    p = sub.add_parser('digest')
    p.add_argument('--inventory', required=True)
    p.add_argument('--out', required=True)
    p.add_argument('--ids')
    p.add_argument('--since')
    p = sub.add_parser('memory')
    p.add_argument('--out', required=True)
    p.add_argument('--inventory')
    p = sub.add_parser('health')
    p.add_argument('--notes')
    p = sub.add_parser('secrets')
    p.add_argument('--notes')
    p.add_argument('--projects', action='store_true', help='连各项目文件夹里的交接说明一起查')
    p = sub.add_parser('rules')
    p.add_argument('--target', choices=('claude', 'codex'), required=True)
    p.add_argument('--install', action='store_true')
    p = sub.add_parser('retention')
    p.add_argument('--days', type=int)
    p = sub.add_parser('state')
    p.add_argument('--notes')
    p.add_argument('--mark', choices=('first', 'update', 'final', 'handover'))
    p.add_argument('--expires')
    p.add_argument('--offsite', type=lambda s: s.lower() in ('1', 'true', 'yes', '是'))
    a = ap.parse_args()
    handler = {'where': cmd_where, 'scan': cmd_scan, 'digest': cmd_digest, 'memory': cmd_memory,
               'health': cmd_health, 'secrets': cmd_secrets, 'rules': cmd_rules,
               'retention': cmd_retention, 'state': cmd_state}[a.cmd]
    sys.exit(handler(a) or 0)


if __name__ == '__main__':
    main()
