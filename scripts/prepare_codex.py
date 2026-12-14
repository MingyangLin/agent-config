"""Prepare reviewable Codex fragments; never write to a live Agent home."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def is_within(path, parent):
    return path == parent or parent in path.parents


def prepare(output, codex_home, serena_python):
    output, codex_home = Path(output).resolve(), Path(codex_home).resolve()
    protected = {codex_home, (Path.home() / '.codex').resolve()}
    if os.environ.get('CODEX_HOME'):
        protected.add(Path(os.environ['CODEX_HOME']).resolve())
    if any(is_within(output, home) or is_within(home, output) for home in protected):
        raise ValueError("Output and all current/target Codex homes must be separate directories")
    if is_within(ROOT, output) or is_within(output, ROOT / '.git'):
        raise ValueError("Output must not be the repository root, its ancestor, or Git metadata")
    if output.exists() and any(output.iterdir()):
        raise ValueError("Output must be empty; existing files will not be overwritten")
    serena_python = Path(serena_python).resolve()
    if not serena_python.is_file():
        raise ValueError("Serena Python interpreter does not exist")
    output.mkdir(parents=True, exist_ok=True)
    shutil.copytree(ROOT / 'skills/commit-message', output / 'skills/commit-message')
    shutil.copytree(ROOT / 'skills/project-hygiene', output / 'skills/project-hygiene')
    wrapper = codex_home / 'hook-scripts/serena-hook-entry.py'
    (output / 'hook-scripts').mkdir()
    shutil.copyfile(ROOT / 'hooks/serena/serena-hook-entry.py',
                    output / 'hook-scripts/serena-hook-entry.py')
    # Windows process quoting; emitted hooks target the final install location.
    command = subprocess.list2cmdline([
        str(serena_python), '-X', 'utf8', str(wrapper), 'remind', '--client=codex'])
    def hook(cmd):
        return {'type': 'command', 'command': cmd}
    hooks = {'hooks': {
        'PreToolUse': [
            {'matcher': 'Bash', 'hooks': [hook(command)]},
            {'matcher': '^mcp__serena__.*$', 'hooks': [hook(command)]}],
        'SessionStart': [{'matcher': 'startup|resume', 'hooks': [
            hook('serena-hooks activate --client=codex')]}],
        'SessionEnd': [{'hooks': [hook('serena-hooks cleanup --client=codex')]}]}}
    (output / 'hooks.json').write_text(json.dumps(hooks, indent=2) + '\n', encoding='utf-8')
    for name in ('serena', 'preferences', 'serena-conda-tls'):
        shutil.copyfile(ROOT / f'adapters/codex/{name}.example.toml', output / f'{name}.toml')
    (output / 'PREPARED.txt').write_text(
        'Prepared only. Review and merge fragments manually; no live settings changed.\n'
        'Hooks use the final target home supplied to --codex-home.\n'
        'Install serena-agent==1.7.0 separately with uv; restart and verify in Codex.\n',
        encoding='utf-8')
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT / 'dist/codex')
    parser.add_argument('--codex-home', type=Path, required=True,
                        help='Final target home; hooks reference this path, but nothing is written there')
    parser.add_argument('--serena-python', type=Path, required=True,
                        help='Python interpreter in the Serena uv tool environment')
    args = parser.parse_args()
    if sys.platform != 'win32':
        parser.error('This adapter currently generates Windows hook commands only')
    try:
        print(f'Prepared: {prepare(args.output, args.codex_home, args.serena_python)}')
    except (ValueError, OSError) as exc:
        parser.exit(1, f'{exc}\n')


if __name__ == '__main__':
    main()
