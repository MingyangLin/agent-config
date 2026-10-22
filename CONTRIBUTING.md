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

Validate changed components locally and update the scope in `docs/verification.md`.
Validation tools and fixtures need not be published with this configuration collection.
Before committing or pushing, review the exact diff, staged files, and Git history
for credentials and personal information. Keep collection dates and personal
environment metadata out of public files. Secret scanning supplements manual
review; it does not prove all secrets have been detected. Never copy real API
keys, access/refresh tokens, authentication files, private endpoints, or private
runtime values into examples. Use explicit placeholders and configure credentials
separately on the local machine.
If a secret is found in history, stop publication and address the history and
credential exposure before pushing; deleting only the current file is insufficient.
Check skill behavior through actual Agent invocations before claiming it verified.

When Codex contributes, use a commit trailer:

```text
Co-authored-by: Codex <noreply@openai.com>
```

Use the human author's public attribution identity; keep private email addresses
out of published commits. Do not claim tests that were not run.
