"""Check public files, staged blobs, and optionally history without printing secrets."""
import argparse
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
RULES = {
    'provider-token': re.compile(
        rb'\b(?:sk-(?:proj-|ant-)?[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}'
        rb'|github_pat_[A-Za-z0-9_]{20,}|xox[baprs]-[A-Za-z0-9-]{20,}'
        rb'|AIza[A-Za-z0-9_-]{30,}|AKIA[A-Z0-9]{16})\b'),
    'private-key': re.compile(rb'-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----'),
    'credential-value': re.compile(
        rb'''(?im)["']?(?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|password|authorization)["']?\s*[:=]\s*["'](?:Bearer\s+)?[A-Za-z0-9_./+!@=-]{12,}["']'''),
    'bearer-token': re.compile(rb'(?i)\bBearer\s+[A-Za-z0-9_./+=-]{20,}'),
    'url-credentials': re.compile(rb'https?://[^\s/:<>]+:[^\s/@<>]+@'),
    'personal-windows-path': re.compile(rb'(?i)\b[A-Z]:[/\\]+Users[/\\]+(?!Public\b)[A-Za-z0-9_.-]+'),
}
FORBIDDEN = {'auth.json', 'credentials.json', 'token.json', 'tokens.json', 'config.toml'}


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT, stderr=subprocess.PIPE)


def findings(name, data):
    """Return only rule names and line numbers, never matching values."""
    result = []
    path = Path(name)
    if (path.name in FORBIDDEN or path.name == '.env'
            or (path.name.startswith('.env.') and path.name != '.env.example')
            or path.suffix.lower() in {'.pem', '.key', '.p12', '.pfx'}):
        result.append(('sensitive-filename', 0))
    for label, pattern in RULES.items():
        for match in pattern.finditer(data):
            result.append((label, data[:match.start()].count(b'\n') + 1))
    return result


def check(history=False):
    count = 0
    issues = []

    def inspect(label, name, data):
        nonlocal count
        count += 1
        for rule, line in findings(name, data):
            # Paths are public file identifiers; matched data is never included.
            issues.append(f'{label}: {rule}, line {line}')

    paths = git('ls-files', '-z', '--cached', '--others', '--exclude-standard').split(b'\0')
    for raw in sorted(set(paths) - {b''}):
        name = raw.decode('utf-8')
        path = ROOT / name
        if path.is_file():
            inspect(name, name, path.read_bytes())
    # Inspect the index independently: a redacted working tree can hide a staged key.
    for entry in git('ls-files', '--stage', '-z').split(b'\0'):
        if not entry:
            continue
        metadata, raw = entry.split(b'\t', 1)
        mode, oid, stage = metadata.split()
        if mode == b'160000':
            continue
        name = raw.decode('utf-8')
        inspect(f'index:{name}', name, git('cat-file', 'blob', oid.decode()))
    if history:
        for entry in git('rev-list', '--objects', '--all').splitlines():
            oid, _, raw = entry.partition(b' ')
            kind = git('cat-file', '-t', oid.decode()).strip()
            if kind not in (b'blob', b'commit', b'tag'):
                continue
            name = raw.decode('utf-8')
            inspect(f'history:{oid.decode()[:12]}:{name}', name,
                    git('cat-file', kind.decode(), oid.decode()))
    if issues:
        print('\n'.join(issues), file=sys.stderr)
        print(f'Public-data check failed: {len(issues)} findings; values withheld', file=sys.stderr)
        return 1
    print(f'Public-data check passed: {count} file/object checks; no configured pattern matched')
    return 0


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--history', action='store_true', help='Also scan objects reachable from all local refs')
    args = parser.parse_args()
    try:
        sys.exit(check(args.history))
    except (OSError, ValueError, subprocess.CalledProcessError):
        # Do not echo Git output or arbitrary exception text that might contain data.
        print('Public-data check could not complete; inspect repository access locally', file=sys.stderr)
        sys.exit(2)
