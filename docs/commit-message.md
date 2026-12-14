# Commit Message

[Skill instructions](../skills/commit-message/SKILL.md) · [Provenance](../skills/commit-message/PROVENANCE.md)

Ask the Agent to use `commit-message` to inspect the intended Git changes and
draft a commit message. It must leave the repository unchanged.

Staged changes take precedence unless a different snapshot is explicitly
requested. With nothing staged, the skill inspects tracked unstaged changes and
labels that basis. Untracked files are excluded unless explicitly requested;
an empty selected scope produces an explanation rather than an invented message.

## Illustrative small-change output

The staged change fixes UTF-8 decoding in the hook runner; unstaged edits are excluded.

```text
fix(hooks): preserve UTF-8 input in the runner
```

## Illustrative substantial-change output

The staged changes separate client configuration from shared workflow files and introduce a migration step.

```text
refactor(config)!: separate client adapters from shared workflows

- Move client-specific settings into adapter directories
- Require existing installations to merge the new adapter fragment
```

These examples explain the output format; they are not observations from a
completed Agent test or claims about changes made by this repository. A body
is useful when behavior, rationale, or migration needs explanation, not simply
because many files changed. Testing claims require execution evidence.
