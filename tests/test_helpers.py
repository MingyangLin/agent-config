"""Exercise file boundaries and hook output/exit behavior without live settings."""
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('prepare_codex', ROOT / 'scripts/prepare_codex.py')
preparation = importlib.util.module_from_spec(spec)
spec.loader.exec_module(preparation)


def temporary_directory(prefix):
    # Keep fixtures inside the workspace, including under managed Windows sandboxes.
    work = ROOT / 'work'
    work.mkdir(exist_ok=True)
    return tempfile.TemporaryDirectory(prefix=prefix, dir=work)


class PreparationTests(unittest.TestCase):
    def setUp(self):
        self.temp = temporary_directory('agent-config-')
        self.addCleanup(self.temp.cleanup)
        self.base = Path(self.temp.name)
        self.target = self.base / 'final target with spaces'
        self.target.mkdir()
        self.sentinel = self.target / 'config.toml'
        self.sentinel.write_text('existing = true\n', encoding='utf-8')
        self.output = self.base / 'prepared'

    def test_prepares_final_paths_without_touching_destination(self):
        preparation.prepare(self.output, self.target, sys.executable)
        self.assertEqual(self.sentinel.read_text(), 'existing = true\n')
        self.assertEqual([p.name for p in self.target.iterdir()], ['config.toml'])
        data = json.loads((self.output / 'hooks.json').read_text())
        hooks = data['hooks']
        self.assertEqual(len(hooks['PreToolUse']), 2)
        command = hooks['PreToolUse'][0]['hooks'][0]['command']
        self.assertIn(str(self.target / 'hook-scripts/serena-hook-entry.py'), command)
        self.assertNotIn(str(self.output), command)
        self.assertIn('"', command)  # space-containing final path is quoted
        self.assertEqual(hooks['PreToolUse'][1]['matcher'], '^mcp__serena__.*$')
        self.assertEqual(
            (self.output / 'skills/commit-message/SKILL.md').read_bytes(),
            (ROOT / 'skills/commit-message/SKILL.md').read_bytes())

    def test_nonempty_output_is_preserved(self):
        self.output.mkdir()
        existing = self.output / 'keep.txt'
        existing.write_text('keep')
        with self.assertRaises(ValueError):
            preparation.prepare(self.output, self.target, sys.executable)
        self.assertEqual(existing.read_text(), 'keep')
        self.assertEqual(list(self.output.iterdir()), [existing])

    def test_rejects_target_overlap_and_missing_interpreter(self):
        for output in (self.target, self.target / 'nested', self.base):
            with self.subTest(output=output), self.assertRaises(ValueError):
                preparation.prepare(output, self.target, sys.executable)
        with self.assertRaises(ValueError):
            preparation.prepare(self.output, self.target, self.base / 'missing-python')
        self.assertFalse(self.output.exists())

    def test_rejects_current_home_even_with_different_target(self):
        current = self.base / 'current-codex'
        with patch.dict(os.environ, {'CODEX_HOME': str(current)}):
            with self.assertRaises(ValueError):
                preparation.prepare(current / 'nested', self.target, sys.executable)
        self.assertFalse(current.exists())

    def test_rejects_repository_root_and_git_metadata(self):
        for output in (ROOT, ROOT / '.git/prepared'):
            with self.subTest(output=output), self.assertRaises(ValueError):
                preparation.prepare(output, self.target, sys.executable)


class HookWrapperTests(unittest.TestCase):
    def run_stub(self, body, payload='工具调用：中文\n'):
        temp = temporary_directory('agent-hook-')
        self.addCleanup(temp.cleanup)
        base = Path(temp.name)
        package = base / 'serena'
        package.mkdir()
        (package / '__init__.py').write_text('', encoding='utf-8')
        (package / 'hooks.py').write_text(body, encoding='utf-8')
        env = dict(os.environ, PYTHONPATH=str(base), CODEX_HOME=str(base / 'home'))
        result = subprocess.run(
            [sys.executable, str(ROOT / 'hooks/serena/serena-hook-entry.py'),
             'remind', '--client=codex'],
            input=payload.encode('utf-8'), capture_output=True, env=env, check=False)
        return result, base

    def test_utf8_output_is_preserved(self):
        result, base = self.run_stub(
            "import sys\ndef hook_commands():\n    print(sys.stdin.read(), end='')\n")
        self.assertEqual(result.returncode, 0)
        self.assertEqual(result.stdout.decode('utf-8').replace('\r\n', '\n'), '工具调用：中文\n')
        self.assertEqual(result.stderr, b'')
        self.assertFalse((base / 'home').exists())

    def test_policy_exit_is_not_converted_to_exception(self):
        result, base = self.run_stub(
            "import sys\ndef hook_commands():\n    print('deny', file=sys.stderr)\n    raise SystemExit(2)\n")
        self.assertEqual(result.returncode, 2)
        self.assertEqual(result.stderr.decode('utf-8').strip(), 'deny')
        self.assertFalse((base / 'home').exists())

    def test_exception_is_logged_without_explicit_payload_capture(self):
        marker = 'PRIVATE_PAYLOAD_NOT_FOR_LOGS'
        result, base = self.run_stub(
            "def hook_commands():\n    raise RuntimeError('stub failure')\n", marker)
        self.assertEqual(result.returncode, 1)
        logs = list((base / 'home/hook-errors').glob('*.log'))
        self.assertEqual(len(logs), 1)
        self.assertIn('stub failure', logs[0].read_text(encoding='utf-8'))
        self.assertNotIn(marker, logs[0].read_text(encoding='utf-8'))
        self.assertIn('Serena hook error details:', result.stderr.decode('utf-8'))


if __name__ == '__main__':
    unittest.main()
