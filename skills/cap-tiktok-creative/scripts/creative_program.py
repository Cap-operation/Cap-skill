#!/usr/bin/env python3
"""船长素材大师：找到、安装或升级本机的素材程序。只用 Python 标准库。

  python3 creative_program.py check             # 只读：程序在哪、版本、要不要升级
  python3 creative_program.py install           # 没找到才安装；找到了不动它
  python3 creative_program.py upgrade           # 只预览要换哪些程序文件
  python3 creative_program.py upgrade --apply   # 换程序文件，旧文件先备份

找程序的顺序：环境变量 CAP_CREATIVE_HOME 指定的文件夹 → ~/CaptainBackup →
~/Desktop/CaptainBackup → ~/Documents/CaptainBackup（Windows 另外看 OneDrive 里的桌面和文档）。
都没有时 install 解到 CAP_CREATIVE_HOME（设了的话）或 ~/CaptainBackup。

本脚本从不打开、读取或复制 Key 文件（.env），也不碰任务库 .comet/、作品 projects/、
tasks/、outputs/ 和运行环境 .captain-runtime/；升级只替换安装包里带的程序文件。
结果以 JSON 打印到标准输出；出错时退出码为 1。
"""

import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import shutil
import stat
import sys
import tempfile
import time
import zipfile

HERE = Path(__file__).resolve().parent
BUNDLE = HERE.parent / 'assets' / 'creative-program.zip'
BUNDLE_SHA256 = '741ea2667bd07271cce322e20ae765bebf8ad1e3db1c6186257c3c8ba15da2f2'
BUNDLE_VERSION = '0.3.17-standalone'
TOP = 'CaptainBackup'
ENV_VAR = 'CAP_CREATIVE_HOME'
MARKERS = ('classroom.py', 'PACKAGE-MANIFEST.json')
# 使用者自己的东西：升级、安装都不写这些位置
USER_DIRS = {'.comet', '.captain-runtime', 'projects', 'outputs', 'tasks'}
BACKUP_DIR = '.cap-upgrade-backups'


def is_user_path(rel):
    parts = PurePosixPath(rel).parts
    if not parts:
        return True
    if parts[0] in USER_DIRS or parts[0] == BACKUP_DIR:
        return True
    name = parts[-1]
    return name == '.env' or name.startswith('.env-') or (name.startswith('.env.') and name != '.env.example')


def candidates():
    home = Path.home()
    found = []
    custom = os.environ.get(ENV_VAR, '').strip()
    if custom:
        found.append(('环境变量 ' + ENV_VAR, Path(custom).expanduser()))
    found += [('主目录', home / TOP), ('桌面', home / 'Desktop' / TOP), ('文档', home / 'Documents' / TOP)]
    if os.name == 'nt':
        for base in (os.environ.get('OneDrive'), os.environ.get('OneDriveConsumer'), str(home / 'OneDrive')):
            if base:
                found += [('OneDrive 桌面', Path(base) / 'Desktop' / TOP),
                          ('OneDrive 文档', Path(base) / 'Documents' / TOP)]
    seen, unique = set(), []
    for label, path in found:
        key = os.path.normcase(str(path))
        if key not in seen:
            seen.add(key)
            unique.append((label, path))
    return unique


def is_program(path):
    return path.is_dir() and all((path / m).is_file() for m in MARKERS)


def locate():
    for label, path in candidates():
        if is_program(path):
            return label, path
    return None, None


def default_target():
    custom = os.environ.get(ENV_VAR, '').strip()
    return Path(custom).expanduser() if custom else Path.home() / TOP


def version_of(program):
    try:
        data = json.loads((program / 'PACKAGE-MANIFEST.json').read_text(encoding='utf-8'))
        return str(data.get('version') or ''), str(data.get('edition') or '')
    except (OSError, ValueError):
        return '', ''


def version_key(text):
    numbers = []
    for piece in text.split('-', 1)[0].split('.'):
        digits = ''.join(ch for ch in piece if ch.isdigit())
        numbers.append(int(digits) if digits else 0)
    return tuple(numbers)


def runner_hint():
    if os.name == 'nt':
        return r'.\captain-python.cmd classroom <命令>'
    return './captain-python.command classroom.py <命令>'


def open_bundle():
    if not BUNDLE.is_file():
        raise SystemExit(fail('技能里缺少素材程序安装包 assets/creative-program.zip，请说“更新你自己”把模块装全。'))
    digest = hashlib.sha256(BUNDLE.read_bytes()).hexdigest()
    if digest != BUNDLE_SHA256:
        raise SystemExit(fail('技能里的素材程序安装包校验不通过，已停止。请说“更新你自己”重新安装官方版。'))
    return zipfile.ZipFile(BUNDLE)


def members(bundle):
    """安装包里的程序文件：(包内路径, 相对程序目录的路径, ZipInfo)；拒绝越界和链接。"""
    out = []
    for info in bundle.infolist():
        name = info.filename
        if info.is_dir():
            continue
        path = PurePosixPath(name)
        if path.is_absolute() or '..' in path.parts or '\\' in name or ':' in name or not path.parts or path.parts[0] != TOP:
            raise SystemExit(fail(f'安装包里有不安全的路径：{name}'))
        if stat.S_ISLNK(info.external_attr >> 16):
            raise SystemExit(fail(f'安装包里有链接文件：{name}'))
        rel = PurePosixPath(*path.parts[1:]).as_posix()
        if rel and not is_user_path(rel):
            out.append((name, rel, info))
    return out


def write_member(bundle, info, target):
    target.parent.mkdir(parents=True, exist_ok=True)
    with bundle.open(info) as src, open(target, 'wb') as dst:
        shutil.copyfileobj(src, dst)
    mode = (info.external_attr >> 16) & 0o777
    if os.name != 'nt':
        os.chmod(target, 0o755 if mode & 0o111 else 0o644)


def fail(message):
    print(json.dumps({'ok': False, 'error': message}, ensure_ascii=False, indent=1))
    return 1


def report(data):
    print(json.dumps(data, ensure_ascii=False, indent=1))
    return 0


def user_data_summary(program):
    """只看在不在，不打开任何文件。"""
    return {
        'key_file_present': (program / '.env').is_file(),
        'task_store_present': (program / '.comet').is_dir(),
        'projects_present': (program / 'projects').is_dir(),
        'tasks_present': (program / 'tasks').is_dir(),
    }


def cmd_check(_args):
    label, program = locate()
    base = {'ok': True, 'bundled_version': BUNDLE_VERSION,
            'searched': [str(p) for _, p in candidates()], 'runner': runner_hint()}
    if not program:
        return report(dict(base, found=False, install_target=str(default_target()),
                           next_step='没找到素材程序：运行 install 安装（不花钱，不联网）。'))
    version, edition = version_of(program)
    newer = bool(version) and version_key(version) < version_key(BUNDLE_VERSION)
    return report(dict(base, found=True, program_dir=str(program), found_in=label,
                       installed_version=version, edition=edition, upgrade_available=newer,
                       user_data=user_data_summary(program),
                       next_step=('有新版程序：先运行 upgrade 预览，用户同意后加 --apply。' if newer
                                  else '程序已就绪，在程序目录里用随包运行器执行命令。')))


def cmd_install(_args):
    label, program = locate()
    if program:
        version, _ = version_of(program)
        return report({'ok': True, 'installed': False, 'program_dir': str(program), 'found_in': label,
                       'installed_version': version, 'bundled_version': BUNDLE_VERSION,
                       'message': '已经装过，原样保留，没有覆盖。要换新版用 upgrade。'})
    target = default_target()
    if target.exists() and any(target.iterdir()):
        return fail(f'{target} 已存在但不是完整的素材程序，为了不覆盖里面的东西已停止。'
                    '请把它改名或挪走后再装，或设置环境变量 ' + ENV_VAR + ' 指定别的文件夹。')
    with open_bundle() as bundle:
        files = members(bundle)
        target.parent.mkdir(parents=True, exist_ok=True)
        staging = Path(tempfile.mkdtemp(prefix='.cap-creative-', dir=target.parent))
        try:
            for _, rel, info in files:
                write_member(bundle, info, staging / rel)
            if target.exists():
                target.rmdir()
            staging.rename(target)
        except BaseException:
            shutil.rmtree(staging, ignore_errors=True)
            raise
    return report({'ok': True, 'installed': True, 'program_dir': str(target), 'files': len(files),
                   'installed_version': BUNDLE_VERSION, 'runner': runner_hint(),
                   'message': '素材程序已装好。下一步在程序目录运行 setup --offline 自检；'
                              'Key 由使用者本人双击“配置模型Key”隐藏输入。'})


def cmd_upgrade(args):
    label, program = locate()
    if not program:
        return fail('没找到已安装的素材程序，请先运行 install。')
    version, edition = version_of(program)
    if edition and edition != 'standalone' and not args.force:
        return fail(f'本机程序是另一个版本类型（{edition}），为了不弄丢它的设置已停止升级。'
                    '确实要换成技能里带的版本，先和使用者确认，再加 --force。')
    if version and version_key(version) >= version_key(BUNDLE_VERSION) and not args.force:
        return report({'ok': True, 'upgraded': False, 'program_dir': str(program),
                       'installed_version': version, 'bundled_version': BUNDLE_VERSION,
                       'message': '程序已是这一版或更新，不用升级。'})
    with open_bundle() as bundle:
        files = members(bundle)
        changed, added = [], []
        for name, rel, info in files:
            current = program / rel
            if not current.exists():
                added.append(rel)
            elif current.is_file():
                with bundle.open(info) as src:
                    if hashlib.sha256(src.read()).hexdigest() != hashlib.sha256(current.read_bytes()).hexdigest():
                        changed.append(rel)
            else:
                return fail(f'{current} 不是普通文件，已停止，请人工核对。')
        plan = {'ok': True, 'program_dir': str(program), 'found_in': label, 'installed_version': version,
                'edition': edition, 'bundled_version': BUNDLE_VERSION, 'replace': changed, 'add': added,
                'kept': 'Key 文件、任务库、作品、任务记录和运行环境原样保留，不在替换范围内。'}
        if not args.apply:
            return report(dict(plan, upgraded=False, message='这是预览，没有改任何文件。用户同意后加 --apply。'))
        stamp = time.strftime('%Y%m%d-%H%M%S')
        backup = program / BACKUP_DIR / stamp
        for rel in changed:
            dest = backup / rel
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(program / rel, dest)
        by_rel = {rel: info for _, rel, info in files}
        for rel in changed + added:
            write_member(bundle, by_rel[rel], program / rel)
    return report(dict(plan, upgraded=True, backup=str(backup) if changed else None,
                       message='程序文件已换成新版；被换掉的旧文件在备份文件夹里。'))


def main():
    parser = argparse.ArgumentParser(description='船长素材大师：找到、安装或升级本机素材程序')
    sub = parser.add_subparsers(dest='command', required=True)
    sub.add_parser('check', help='只读：找程序、看版本')
    sub.add_parser('install', help='没找到才安装，找到了不动')
    upgrade = sub.add_parser('upgrade', help='升级程序文件，默认只预览')
    upgrade.add_argument('--apply', action='store_true', help='真的替换（旧文件先备份）')
    upgrade.add_argument('--force', action='store_true', help='版本号相同也按文件比对替换')
    args = parser.parse_args()
    return {'check': cmd_check, 'install': cmd_install, 'upgrade': cmd_upgrade}[args.command](args)


if __name__ == '__main__':
    sys.exit(main())
