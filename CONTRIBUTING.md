# Contributing

Use focused branches such as `codex/config-catalog`, `codex/codex-adapter`,
or `codex/skill-<name>`. Merge after reviewing the diff and validation results.
Do not include unrelated local changes.

- Write English documentation first and update `README.zh-CN.md` when public behavior changes.
- Register new components in `manifest.json`: upstream URL, revision, license evidence,
  local changes, distribution policy, and verification scope.
- A matching `SKILL.md` does not establish that every supporting file is unchanged.
- Keep unknown revisions and untested clients explicitly marked as such.
- Never export an entire Agent home directory or commit credentials and runtime data.
- Do not change a user's permissions, overwrite configuration, or enable hooks as a side effect of validation.

Run `python scripts/check.py` and `python -m unittest discover -s tests -v`.
Before committing or pushing, also run `python scripts/check_public.py --history`.
This scans public worktree files, staged blobs, and reachable local Git objects;
findings show locations and rule names without echoing matched values. Pattern
checks are a supplement to reviewing the exact diff, not proof that all secrets
have been detected. Never copy real API keys, access/refresh tokens, authentication
files, private endpoints, or private runtime values into examples. Use explicit
placeholders and configure credentials separately on the local machine.
If a secret is found in history, stop publication and address the history and
credential exposure before pushing; deleting only the current file is insufficient.
Run skill behavior checks separately using `tests/skills/commit-message.md`.

When Codex contributes, use a commit trailer:

```text
Co-authored-by: Codex <noreply@openai.com>
```

Keep the human author identity configured in Git. Do not claim tests that were not run.
