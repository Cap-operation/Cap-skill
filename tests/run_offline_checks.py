#!/usr/bin/env python3
"""Offline package checks S01-S12 from the acceptance plan. Uses temp dirs only.

Does not touch the real HOME or any installed skills, and makes no network calls.
"""

import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
RESULTS = []


def record(case, ok, detail):
    RESULTS.append((case, ok, detail))
    print(f'{"PASS" if ok else "FAIL"} {case}: {detail}')


def run(args, cwd=None, home=None):
    env = {'PATH': os.environ.get('PATH', '/usr/bin:/bin'), 'HOME': str(home or tempfile.gettempdir())}
    return subprocess.run([sys.executable, '-I', *args], cwd=cwd, env=env,
                          capture_output=True, text=True)


def tree(path):
    return {p.relative_to(path).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(path.rglob('*')) if p.is_file()}


def copy_repo(tmp):
    target = tmp / 'Cap-skill'
    shutil.copytree(ROOT, target, ignore=shutil.ignore_patterns('__pycache__', '.DS_Store', 'dist'))
    return target


def s01_s02_static(tmp):
    result = run([str(ROOT / 'scripts/validate.py')])
    record('S01/S02', result.returncode == 0, result.stdout.strip().splitlines()[0] if result.stdout else result.stderr)


def s03_single_truth_negative(tmp):
    """Validator must reject a duplicated score table and a broken link."""
    repo = copy_repo(tmp / 's03')
    shop = repo / 'skills/cap-tiktok-shop/references/product-selection.md'
    shop.write_text(shop.read_text(encoding='utf-8') + '\n| 价格与利润 | 20 | 重复 |\n[x](../missing.md)\n',
                    encoding='utf-8')
    run([str(repo / 'scripts/update_checksums.py')])
    out = run([str(repo / 'scripts/validate.py')])
    ok = out.returncode == 1 and 'score table' in out.stdout and 'broken link' in out.stdout
    record('S03', ok, 'validator rejects duplicated score table and broken link' if ok else out.stdout[-300:])


def s05_archive_scan(tmp):
    bad = []
    for path in ROOT.rglob('*'):
        if not path.is_file() or 'tests' in path.relative_to(ROOT).parts[:1]:
            continue
        name = path.relative_to(ROOT).as_posix()
        if re.search(r'(^|/)(node_modules|\.runtime|\.git)(/|$)|\.env', name):
            bad.append(name)
        if path.suffix in ('.md', '.json', '.yaml', '.py', '.txt'):
            text = path.read_text(encoding='utf-8')
            if re.search(r'/Users/[A-Za-z0-9._-]+/', text) and path.name != 'run_offline_checks.py':
                bad.append(f'{name}: local path')
    chatwoot_copies = len(list(ROOT.rglob('chatwoot-*'))) + len(list(ROOT.rglob('LICENSE-Chatwoot*')))
    ok = not bad and chatwoot_copies == 0
    record('S05', ok, 'no runtime dirs, env files, local paths or vendored Chatwoot copies' if ok else str(bad[:5]))


def s06_clean_machine(tmp):
    repo = copy_repo(tmp / 's06')
    home = tmp / 's06-home'
    home.mkdir()
    out = run([str(repo / 'scripts/validate.py')], cwd=repo, home=home)
    dest = home / 'skills'
    inst = run([str(repo / 'scripts/install.py'), 'install', '--dest', str(dest)], home=home)
    ok = out.returncode == 0 and inst.returncode == 0 and len([p for p in dest.iterdir() if p.is_dir()]) == len(json.loads((repo / 'modules.json').read_text(encoding='utf-8'))['modules'])
    record('S06', ok, 'validate + install from a copy with empty HOME' if ok else out.stdout + inst.stdout[-300:])


def s07_migration(tmp):
    repo = ROOT
    # 7a: only legacy installed
    dest = tmp / 's07a'
    (dest / 'captain-tiktok').mkdir(parents=True)
    (dest / 'captain-tiktok/SKILL.md').write_text('legacy', encoding='utf-8')
    (dest / 'captain-tiktok-ads').mkdir()
    (dest / 'captain-tiktok-ads/SKILL.md').write_text('legacy', encoding='utf-8')
    out = run([str(repo / 'scripts/install.py'), 'install', '--dest', str(dest), '--disable-legacy'])
    manifest = json.loads((dest / '.cap-tiktok-install.json').read_text(encoding='utf-8'))
    ok_a = (out.returncode == 0 and manifest['legacy_found'].get('captain-tiktok') == 'cap-tiktok-prep'
            and not (dest / 'captain-tiktok').exists()
            and (dest / '.cap-tiktok-backup' / manifest['stamp'] / 'captain-tiktok/SKILL.md').is_file())
    record('S07a', ok_a, 'legacy captain-tiktok maps to cap-tiktok-prep and is moved to backup, not deleted')
    # 7b: legacy + new both present without --disable-legacy -> warned, legacy left alone
    dest = tmp / 's07b'
    (dest / 'captain-tiktok-shop').mkdir(parents=True)
    (dest / 'captain-tiktok-shop/SKILL.md').write_text('legacy', encoding='utf-8')
    out = run([str(repo / 'scripts/install.py'), 'install', '--dest', str(dest)])
    ok_b = out.returncode == 0 and 'Both versions may trigger' in out.stdout and (dest / 'captain-tiktok-shop').exists()
    record('S07b', ok_b, 'duplicate legacy entry reported, nothing removed without consent')
    # 7c: local modification of an installed module is not overwritten
    dest = tmp / 's07c'
    run([str(repo / 'scripts/install.py'), 'install', '--dest', str(dest)])
    edited = dest / 'cap-tiktok-shop/SKILL.md'
    edited.write_text(edited.read_text(encoding='utf-8') + '\n本地修改\n', encoding='utf-8')
    unknown = dest / 'cap-tiktok-ads'
    (unknown / 'notes.md').write_text('用户自己的笔记', encoding='utf-8')
    run([str(repo / 'scripts/install.py'), 'install', '--dest', str(dest)])
    out = run([str(repo / 'scripts/install.py'), 'install', '--dest', str(dest)])
    ok_c = out.returncode == 2 and '本地修改' in edited.read_text(encoding='utf-8') and (unknown / 'notes.md').exists()
    record('S07c', ok_c, 'locally edited modules reported as conflicts and left untouched')


def s08_rollback(tmp):
    dest = tmp / 's08'
    (dest / 'captain-tiktok').mkdir(parents=True)
    (dest / 'captain-tiktok/SKILL.md').write_text('legacy-original', encoding='utf-8')
    before = tree(dest)
    run([str(ROOT / 'scripts/install.py'), 'install', '--dest', str(dest), '--disable-legacy'])
    out = run([str(ROOT / 'scripts/install.py'), 'rollback', '--dest', str(dest)])
    after = {k: v for k, v in tree(dest).items() if not k.startswith('.cap-tiktok')}
    ok = out.returncode == 0 and after == before
    record('S08', ok, 'rollback restores the original files and hashes exactly' if ok else out.stdout[-300:])


def s09_status(tmp):
    dest = tmp / 's09'
    run([str(ROOT / 'scripts/install.py'), 'install', '--dest', str(dest)])
    first = run([str(ROOT / 'scripts/install.py'), 'status', '--dest', str(dest)])
    clean = json.loads(first.stdout.split('\n}', 1)[0] + '\n}')
    edited = dest / 'cap-tiktok-shop/SKILL.md'
    before = tree(dest)
    edited.write_text(edited.read_text(encoding='utf-8') + '\n本地修改\n', encoding='utf-8')
    second = run([str(ROOT / 'scripts/install.py'), 'status', '--dest', str(dest)])
    dirty = json.loads(second.stdout.split('\n}', 1)[0] + '\n}')
    total = len(json.loads((ROOT / 'modules.json').read_text(encoding='utf-8'))['modules'])
    ok = (first.returncode == 0 and len(clean['up_to_date']) == total
          and dirty['modified_locally'] == ['cap-tiktok-shop'] and '本地修改' in edited.read_text(encoding='utf-8')
          and {k: v for k, v in tree(dest).items() if k != 'cap-tiktok-shop/SKILL.md'} ==
              {k: v for k, v in before.items() if k != 'cap-tiktok-shop/SKILL.md'})
    record('S09', ok, 'status is read-only and reports up-to-date and locally edited modules' if ok else second.stdout[-300:])


def s10_self_update(tmp):
    """The installed updater installs a newer package offline, refuses a wrong checksum,
    leaves user-edited modules alone and refuses when there is no install record."""
    newer = copy_repo(tmp / 's10')
    for name in ('VERSION', 'skills/cap-tiktok-prep/VERSION'):
        (newer / name).write_text('99.0.0\n', encoding='utf-8')
    registry = json.loads((newer / 'modules.json').read_text(encoding='utf-8'))
    registry['version'] = '99.0.0'
    (newer / 'modules.json').write_text(json.dumps(registry, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    for script in ('update_overview.py', 'update_checksums.py', 'build_release.py'):
        run([str(newer / 'scripts' / script)])
    package = newer / 'dist/Cap-skill-99.0.0.zip'
    good = hashlib.sha256(package.read_bytes()).hexdigest()
    current = (ROOT / 'VERSION').read_text(encoding='utf-8').strip()

    dest = tmp / 's10-dest'
    run([str(ROOT / 'scripts/install.py'), 'install', '--dest', str(dest)])
    updater = dest / 'cap-skill/scripts/update.py'
    before = tree(dest)
    bad = run([str(updater), 'apply', '--from-zip', str(package), '--sha256', '0' * 64])
    refused = bad.returncode == 1 and tree(dest) == before

    edited = dest / 'cap-tiktok-shop/SKILL.md'
    edited.write_text(edited.read_text(encoding='utf-8') + '\n本地修改\n', encoding='utf-8')
    out = run([str(updater), 'apply', '--from-zip', str(package), '--sha256', good])
    result = json.loads(out.stdout) if out.stdout.strip().startswith('{') else {}
    updated = (out.returncode == 2 and result.get('from_version') == current and result.get('to_version') == '99.0.0'
               and result.get('conflicts') == ['cap-tiktok-shop'] and '本地修改' in edited.read_text(encoding='utf-8')
               and (dest / 'cap-tiktok-prep/VERSION').read_text(encoding='utf-8').strip() == '99.0.0'
               and Path(result.get('backup') or '.', 'cap-skill/SKILL.md').is_file())

    bare = tmp / 's10-bare'
    shutil.copytree(ROOT / 'skills', bare)
    (bare / 'cap-skill/scripts/release-files.sha256').unlink()
    untracked = run([str(bare / 'cap-skill/scripts/update.py'), 'apply', '--from-zip', str(package), '--sha256', good])
    left_alone = (untracked.returncode == 1
                  and (bare / 'cap-tiktok-prep/VERSION').read_text(encoding='utf-8').strip() == current)

    ok = refused and updated and left_alone
    record('S10', ok, 'updater installs a newer package, refuses a wrong checksum, keeps local edits; '
           'an old copy without a file list is left alone'
           if ok else f'refused={refused} updated={updated} left_alone={left_alone} {out.stdout[-300:]}')
    return package, good


def s11_npx_update(tmp, built=None):
    """An install without an install record (npx, symlink mode) updates in place: edited modules are
    kept, the rest are backed up and replaced, a new module is added and linked into the agent folder."""
    package, good = built
    current = (ROOT / 'VERSION').read_text(encoding='utf-8').strip()
    home = tmp / 's11-home'
    canonical = home / '.agents/skills'
    agent = home / '.claude/skills'
    shutil.copytree(ROOT / 'skills', canonical)
    shutil.rmtree(canonical / 'cap-tiktok-learning')
    agent.mkdir(parents=True)
    for module in canonical.iterdir():
        if module.is_dir():
            (agent / module.name).symlink_to(module, target_is_directory=True)
    edited = canonical / 'cap-tiktok-shop/SKILL.md'
    edited.write_text(edited.read_text(encoding='utf-8') + '\n本地修改\n', encoding='utf-8')
    out = run([str(agent / 'cap-skill/scripts/update.py'), 'apply', '--from-zip', str(package), '--sha256', good],
              home=home)
    result = json.loads(out.stdout) if out.stdout.strip().startswith('{') else {}
    learning = agent / 'cap-tiktok-learning'
    ok = (out.returncode == 2 and result.get('from_version') == current and result.get('to_version') == '99.0.0'
          and result.get('conflicts') == ['cap-tiktok-shop'] and '本地修改' in edited.read_text(encoding='utf-8')
          and 'cap-tiktok-learning' in result.get('created', []) and 'cap-skill' in result.get('replaced', [])
          and (agent / 'cap-tiktok-prep/VERSION').read_text(encoding='utf-8').strip() == '99.0.0'
          and (agent / 'cap-skill').is_symlink() and learning.is_symlink()
          and learning.resolve() == (canonical / 'cap-tiktok-learning').resolve()
          and Path(result.get('backup') or '.', 'cap-skill/SKILL.md').is_file()
          and json.loads((canonical / '.cap-tiktok-files.json').read_text(encoding='utf-8'))['version'] == '99.0.0')
    again = run([str(agent / 'cap-skill/scripts/update.py'), 'apply', '--from-zip', str(package), '--sha256', good],
                home=home)
    second = json.loads(again.stdout) if again.stdout.strip().startswith('{') else {}
    ok = ok and again.returncode == 0 and second.get('updated') is False
    record('S11', ok, 'npx-style install without a record updates in place, keeps edits, links the new module'
           if ok else f'{out.returncode} {out.stdout[-400:]} {again.stdout[-200:]}')


def _routing_tokens(text):
    text = text.lower()
    out = set(re.findall(r'[a-z0-9]+', text))
    for seg in re.findall(r'[\u4e00-\u9fff]+', text):
        out |= {seg[i:i + 2] for i in range(len(seg) - 1)}
    return out


def s12_routing(tmp):
    """Each phrase in tests/routing.json must match its module's description better than
    the modules it must not go to. Word overlap only: an approximation, free and offline."""
    import math
    mods = {}
    for path in sorted((ROOT / 'skills').glob('*/SKILL.md')):
        if path.parent.name == 'cap-skill':
            continue
        found = re.search(r'^description:\s*"?(.*?)"?\s*$', path.read_text(encoding='utf-8'), re.M)
        mods[path.parent.name] = _routing_tokens(found.group(1) if found else '')
        if not mods[path.parent.name]:
            record('S12', False, f'no one-line description found in {path.parent.name}/SKILL.md')
            return
    df = {}
    for words in mods.values():
        for word in words:
            df[word] = df.get(word, 0) + 1
    total = len(mods)

    def score(phrase, module):
        return sum(math.log((total + 1) / (df[w] + 0.5)) for w in _routing_tokens(phrase) & mods[module])

    cases = json.loads((ROOT / 'tests/routing.json').read_text(encoding='utf-8'))['cases']
    bad = []
    for case in cases:
        if case['to'] not in mods or any(n not in mods for n in case['not']):
            bad.append(f"unknown module in: {case['say']}")
            continue
        mine = score(case['say'], case['to'])
        losers = [n for n in case['not'] if score(case['say'], n) >= mine]
        if losers:
            bad.append(f"{case['say']} -> {case['to']} ties or loses to {losers}")
    record('S12', not bad, f'{len(cases)} routing phrases match their module first' if not bad else '; '.join(bad[:5]))


def main():
    with tempfile.TemporaryDirectory() as raw:
        tmp = Path(raw)
        built = None
        for case in (s01_s02_static, s03_single_truth_negative, s05_archive_scan,
                     s06_clean_machine, s07_migration, s08_rollback, s09_status, s10_self_update,
                     s12_routing):
            try:
                value = case(tmp)
                if case is s10_self_update:
                    built = value
            except Exception as error:  # report and continue with remaining cases
                record(case.__name__, False, repr(error))
        try:
            if built is None:
                raise RuntimeError('S10 did not build the test package')
            s11_npx_update(tmp, built)
        except Exception as error:
            record('s11_npx_update', False, repr(error))
    failed = [r for r in RESULTS if not r[1]]
    print(f'\n{len(RESULTS) - len(failed)}/{len(RESULTS)} offline checks passed. '
          'S04 (sources/licenses) is reviewed by hand in THIRD_PARTY_NOTICES.md.')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
