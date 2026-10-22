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
Run skill behavior checks separately using `tests/skills/commit-message.md`.

When Codex contributes, use a commit trailer:

```text
Co-authored-by: Codex <noreply@openai.com>
```

Keep the human author identity configured in Git. Do not claim tests that were not run.
