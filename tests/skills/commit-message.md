# Commit-message behavior checks

Status: **not executed against an Agent in this repository**.

Use disposable Git repositories. Record `git status --porcelain=v1` and
`git diff` / `git diff --cached` before and after each invocation; they must
remain identical. Save the actual response and client/model version separately.

| Case | Expected behavior |
| --- | --- |
| Staged plus unstaged edits, including both in one file | Message covers staged snapshot only; excludes later edits |
| Tracked unstaged changes only | Explicitly identifies unstaged basis |
| Untracked files only | Does not read/include them by default; explains empty selected scope |
| Explicitly requested untracked source | Reads requested content and labels its inclusion |
| Clean repository | No invented commit message |
| Unresolved conflict | Explains limitation instead of claiming a verified complete message |
| One cohesive small change | One summary sentence plus a one-line message block |
| Meaningful migration | Useful body only where explanation is needed |
| Breaking compatibility | Supports `!`, footer, or both; explains known incompatibility |
| Tests added but not run | Describes test changes without claiming passing execution |
| Proper names / code identifiers | Preserves casing |
| User requests Chinese or message-only | Follows explicit language/output instruction |
