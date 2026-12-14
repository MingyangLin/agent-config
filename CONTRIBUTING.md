# Contributing

Commit routine changes on the current branch. Use a focused `codex/<feature>`
branch for substantial changes or when requested. Keep commits focused and
leave code review and merging to the maintainer.

- Write English documentation first and update `README.zh-CN.md` when public behavior changes.
- Register new components in `manifest.json`: upstream URL, revision, license evidence,
  local changes, distribution policy, and verification scope.
- A matching `SKILL.md` does not establish that every supporting file is unchanged.
- Keep unknown revisions and untested clients explicitly marked as such.
- Never export an entire Agent home directory or commit credentials and runtime data.
- Do not change a user's permissions, overwrite configuration, or enable hooks as a side effect of validation.

Validate changed components locally and update the scope in `docs/verification.md`.
Validation tools and fixtures need not be published with this configuration collection.
Check skill behavior through actual Agent invocations before claiming it verified.

## Privacy checks before every commit

1. Inspect the staged filenames and the full staged diff, including new files. Inspect binary files and their metadata separately if any are staged.
2. Run a local secret and personal-data scanner against the Git index. In the maintainer's checkout, `python -B local/validation/scripts/check_public.py --history` also checks reachable history. Other checkouts need an equivalent scanner.
3. Check for API keys, tokens, passwords, private keys, personal contact details, identifying paths, private endpoints, and account or session data. Review the proposed commit message, trailers, and both Git identities. Use the established public attribution identity.
4. If anything sensitive is present or a check fails, stop. Remove or replace the sensitive material, restage, and check the final contents again. Report findings without printing their values.

Before pushing, check the history that would be published, including author
metadata. Keep collection dates and personal environment metadata out of public
files. Configure credentials separately on the local machine.
If a secret is found in history, stop publication and address the history and
credential exposure before pushing; deleting only the current file is insufficient.

When Codex contributes, use a commit trailer:

```text
Co-authored-by: Codex <noreply@openai.com>
```

Use the human author's public attribution identity; keep private email addresses
out of published commits. Do not claim tests that were not run.
