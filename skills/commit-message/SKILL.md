---
name: commit-message
description: Inspect Git changes, summarize what changed, and draft a Conventional Commits-style message without staging files or creating a commit. Use when the user asks for a commit message or a summary of changes before committing.
---

# Commit Message

Inspect the intended changes and return a ready-to-copy commit message. When drafting a message, remain read-only: do not stage, commit, amend, reset, switch branches, restore, stash, push, or edit repository files. This restriction applies to the commit-message workflow; it does not prevent an explicitly requested edit to this skill itself.

## Inspect the changes

1. Confirm the current directory is inside a Git worktree with `git rev-parse --show-toplevel`. If it is not, explain that the target repository is needed.
2. Run `git status --short` and `git diff --cached --stat` to determine the available changes.
3. Honor an explicitly requested set of files or snapshot. Otherwise, choose the snapshot as follows:
   - If staged changes exist, inspect `git diff --cached` and draft the message from that snapshot only. Exclude unstaged changes, including unstaged edits to staged files, and untracked files.
   - If nothing is staged, inspect tracked working-tree changes with `git diff --stat` and `git diff`. Clearly label the result as based on unstaged changes.
4. Treat untracked files as excluded by default. List relevant filenames if useful, but do not infer their contents or include them in the message. If the user explicitly identifies untracked files as intended changes, inspect their contents before including them and state that the proposed scope includes untracked files. Do not read sensitive-looking files without explicit authorization for those files.
5. If there are no changes in the selected scope, say so and do not invent a message. If unresolved conflicts or unavailable content prevent an accurate description, explain the limitation instead of presenting a complete message as verified.

Read enough of the selected changes to identify intent, behavior changes, tests, documentation, configuration, migrations, and compatibility impact. Describe outcomes rather than merely listing filenames. For binary changes, use available metadata or an appropriate read-only inspection method; do not infer behavior from filenames alone.

## Choose the message shape

Use Conventional Commits syntax:

```text
type(scope): concise imperative summary
```

Choose the type from `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `build`, `ci`, `chore`, `style`, or `revert`. Add a short scope only when the affected component is clear; otherwise omit the parentheses. Honor explicit user instructions and applicable repository commit conventions.

Keep the subject specific and imperative, normally no longer than 72 characters including the type and scope. Start the summary after the colon with a lowercase word when practical, while preserving the casing of proper names, acronyms, and code identifiers. Do not end it with a period.

Treat a change as small when it has one cohesive purpose and the subject alone explains it accurately. Keep the commit message inside the code block to a single line; the brief summary outside the block is still required unless the user requests message-only output.

Treat a change as substantial when a body is needed to explain meaningful behavior, architectural decisions, migration steps, or compatibility impact. Use a subject, a blank line, then concise `- ` bullets. Each bullet must add distinct information. File count or diff length alone does not justify a body; do not create one bullet per file or repeat the subject.

Use `!`, a `BREAKING CHANGE:` footer, or both only when the selected changes or explicit user context establish a breaking change. Explain the incompatibility when known. Add issue references only when an issue identifier is supplied or present in the selected changes; use closing keywords only when resolution is established.

## Output

Unless the user requests a different format, provide:

1. A brief plain-language summary, scaled to the size of the change. State the selected snapshot and briefly note excluded unstaged or untracked changes when relevant.
2. One fenced `text` block containing only the proposed commit message.

For a small change, keep the summary to one sentence and the commit message to one line. For a substantial change, use a compact summary and a commit message with a useful body. Keep scope notes and inspection limitations outside the commit-message block.

Write the commit message in English unless the user or applicable repository conventions require another language. Mention uncertainty when the changes do not reveal intent; never fabricate motivation, behavior, or completed testing. Describe tests added or changed separately from tests actually run, and claim a passing result only when supported by execution evidence.
