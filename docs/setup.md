# Setup and configuration

[Home](../README.md) · [Catalog](catalog.md) · [Compatibility](compatibility.md)

Choose components independently. This repository currently provides offline
preparation and manual merging, not an unattended full-environment installer.

## Requirements

- Python 3.11+ for the repository helpers (standard library only).
- Windows for `prepare_codex.py` command generation.
- [uv](https://docs.astral.sh/uv/) and Serena's required Python/runtime for Serena.
- A Codex client that supports the selected configuration keys and hook events.

## 1. Install the external Serena dependency

Check an existing installation before changing it:

```powershell
uv tool list
serena --help
```

For a new environment, the locally observed release can be installed separately:

```powershell
uv tool install serena-agent==1.7.0
```

This is a network installation and is not run by the preparation helper. Consult
[upstream installation](https://oraios.github.io/serena/02-usage/010_installation.html)
for supported Python versions and language-server prerequisites. If a different
Serena version already exists, decide whether to keep or change it explicitly.

Locate the interpreter in Serena's tool environment; a common uv Windows layout
is `<uv tool dir>/serena-agent/Scripts/python.exe`, but Scoop installations can
differ. `uv tool dir` helps locate the tool storage. Verify the chosen interpreter:

```powershell
& "<Serena environment>/Scripts/python.exe" -c "import importlib.metadata as m; print(m.version('serena-agent'))"
```

## 2. Prepare files for review

From the repository root, replace the interpreter placeholder with its actual path:

```powershell
python scripts/prepare_codex.py --codex-home "$HOME/.codex" --serena-python "<Serena environment>/Scripts/python.exe" --output dist/codex
```

If you use `CODEX_HOME`, supply that directory instead. Output must be empty and
separate from both the supplied target home and the current Codex home. The
script refuses an existing nonempty directory and never writes to the target home.

It prepares the commit-message and project-hygiene skill directories, a hook wrapper, `hooks.json`, and three TOML
fragments. Generated commands reference the **final target home**, not `dist`.

## 3. Adopt selected files

Back up each existing destination before changing it. These steps are manual:

1. Copy the selected prepared `skills/commit-message/` and/or `skills/project-hygiene/`
   to the configured skill directory.
   The observed setup uses `~/.codex/skills/`; confirm the current client's
   discovery path in [official skills guidance](https://learn.chatgpt.com/docs/build-skills).
   Stop if the destination exists; compare it rather than overwrite local edits.
   Project Hygiene can be selected automatically or invoked with `$project-hygiene`.
   It guides file placement during work and cleanup before handoff; installation
   alone does not guarantee invocation on every edit. A mandatory workflow needs
   an explicit instruction in the applicable Agent/project instructions, adopted
   separately; no global instructions or hooks are changed by preparation.
2. Merge `serena.toml` into the target `config.toml`. Do not duplicate an existing
   `[mcp_servers.serena]` table. Ensure `serena` and `serena-hooks` are on the
   PATH inherited by the desktop client.
3. If adopting hooks, copy `hook-scripts/serena-hook-entry.py` to the target
   home's `hook-scripts/`. Merge the generated event entries into the existing
   `hooks.json` without dropping other hooks or adding duplicates.
4. Review `preferences.toml` separately. Enable `features.hooks` when adopting
   hooks; the remaining model/memory preferences are optional. Keep your own
   permissions and project trust decisions.
5. Only merge `serena-conda-tls.toml` when a reproduced TLS failure is caused by
   inherited Conda certificate variables. This fragment affects Serena only and
   does not disable certificate verification.

For custom MCP discovery and configuration, consult
[official MCP guidance](https://learn.chatgpt.com/docs/extend/mcp?surface=cli).

## 4. Install third-party skills and reconnect plugins

Use the upstream paths in [the catalog](catalog.md) and `manifest.json`.
For skills with a confirmed source revision, request that exact revision and
subdirectory through the client's installer, or copy the reviewed upstream
directory according to its license. Do not substitute HEAD for unknown revisions
while claiming exact reproduction. Supporting files still require review.

For example, in Codex, request:

```text
Use skill-installer to install skills/canvas-design from anthropics/skills
at revision dbd4588f9e1033efb41dad4bef2f7947c8993d44.
```

Review the installer's proposed source and destination. For `humanizer`, choose
a reviewed upstream revision because the exact local historical base is unknown.
Keep `hatch-pet` disabled unless intentionally re-enabling it. The restricted
`docx` payload is not supplied here; obtain document capabilities through an
authorized distribution. Client-managed plugins should be selected in the
client UI, with account authorization completed separately.

## 5. Verify in a fresh client session

Restart/reconnect the relevant client and MCP process. Check Serena project
activation and a harmless semantic read on a disposable project. Exercise
SessionStart, a reminder event, reset after a Serena tool call, and SessionEnd
before marking hooks verified. Check commit-message against staged and unstaged
changes, untracked-only and clean repositories, conflicts, output formatting,
and language instructions. Compare Git state before and after each invocation;
the skill must not change it.

The helper tests are not a replacement for these end-to-end checks. For a new
computer, follow the same component choices; for a different Agent, first add
and validate a client adapter.
