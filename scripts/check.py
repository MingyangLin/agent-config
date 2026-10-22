"""Validate the public catalog without reading the user's Agent configuration."""
import hashlib
import json
from pathlib import Path
import re
import sys
import tomllib

ROOT = Path(__file__).resolve().parents[1]


def check():
    manifest = json.loads((ROOT / 'manifest.json').read_text(encoding='utf-8'))
    assert manifest['schema_version'] == 1
    ids = [c['id'] for c in manifest['components']]
    assert len(ids) == len(set(ids)), 'Duplicate component IDs'
    for component in manifest['components']:
        for key in ('kind', 'origin', 'distribution', 'license', 'verification'):
            assert component.get(key), f"{component['id']}: missing {key}"
        if component['distribution'] == 'included':
            assert (ROOT / component['path']).is_dir()
        for path in component.get('adapters', []):
            tomllib.loads((ROOT / path).read_text(encoding='utf-8'))
        for path, expected in component.get('fingerprints', {}).items():
            content = (ROOT / path).read_bytes().replace(b'\r\n', b'\n')
            assert hashlib.sha256(content).hexdigest() == expected, f'Changed import: {path}'
        for dependency in component.get('depends_on', []):
            assert dependency in ids
    for path in (ROOT / 'adapters/codex').glob('*.toml'):
        tomllib.loads(path.read_text(encoding='utf-8'))
    for path in ROOT.rglob('*.md'):
        if any(part.startswith('.') for part in path.relative_to(ROOT).parts):
            continue
        if path.is_relative_to(ROOT / 'dist'):
            continue
        for target in re.findall(r'\]\(([^)]+)\)', path.read_text(encoding='utf-8')):
            if '://' in target or target.startswith('#'):
                continue
            assert (path.parent / target.split('#')[0]).exists(), f'{path}: broken link {target}'
    print(f'Catalog OK: {len(ids)} components; TOML, fingerprints, and local Markdown links checked')


if __name__ == '__main__':
    try:
        check()
    except (AssertionError, ValueError, OSError) as exc:
        print(f'Check failed: {exc}', file=sys.stderr)
        sys.exit(1)
