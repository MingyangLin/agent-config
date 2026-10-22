import importlib.util
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('check_public', ROOT / 'scripts/check_public.py')
scanner = importlib.util.module_from_spec(spec)
spec.loader.exec_module(scanner)


class PublicDataTests(unittest.TestCase):
    def test_detects_key_without_returning_its_value(self):
        fake = b'sk-' + b'A' * 30
        result = scanner.findings('example.txt', b'first line\n' + fake)
        self.assertIn(('provider-token', 2), result)
        self.assertNotIn(fake.decode(), repr(result))

    def test_detects_generic_credential_assignment(self):
        value = b'api_' + b'key = "' + b'B' * 24 + b'"'
        self.assertIn(('credential-value', 1), scanner.findings('example.toml', value))

    def test_detects_forbidden_names_and_allows_placeholders(self):
        self.assertTrue(scanner.findings('auth.json', b'{}'))
        placeholder = b'api_' + b'key = "<YOUR_KEY>"'
        self.assertEqual(scanner.findings('.env.example', placeholder), [])


if __name__ == '__main__':
    unittest.main()
