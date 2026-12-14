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
   PATH inherited by the desktop client. The template leaves tool approvals
   to you. If you used an earlier copy, review any existing approval for
   `replace_in_files` separately. Preparing new files leaves that setting intact.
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

## 4. Install optional plugins and skills

### Context Mode on Windows

[Context Mode](catalog.md#context-mode) ships its MCP server, hooks and skills
in one Codex plugin. The offline helper prepares only the repository's files.
Keep Serena's MCP entry and hooks in place. Check for an existing marketplace,
plugin or standalone server before installing anything.

```powershell
codex plugin marketplace list
codex mcp list
```

If the marketplace is present, run `codex plugin list --marketplace context-mode`.
For [version 2.2.20](verification.md), use Node.js 24.15.0 or later and Git
for Windows. Confirm the Git location seen by the process that starts Codex.

```powershell
node --version
(Get-Command git.exe).Source
```

Version 2.2.20 looks for Git Bash relative to the first `git.exe` on PATH.
If that path points to a Scoop shim, try the following in one PowerShell
session before starting the CLI there.

```powershell
$gitRoot = scoop prefix git
if ((Test-Path -LiteralPath "$gitRoot\cmd\git.exe") -and
    (Test-Path -LiteralPath "$gitRoot\bin\bash.exe")) {
    $env:Path = "$gitRoot\cmd;$env:Path"
}
```

For desktop use, put the Git installation's `cmd` directory ahead of the
Scoop shims in your user PATH and restart the client. Keep the other entries.
Use the stable `current` path so upgrades can switch Git versions.

For a first install, follow the [upstream guide](https://contextmode.ai/docs/engine/install).
Skip any step already completed. These commands follow the marketplace's
current release. The manifest records the revision tested here.

```powershell
codex plugin marketplace add mksglu/context-mode
codex plugin add context-mode@context-mode
```

Review the [plugin hooks](https://developers.openai.com/codex/hooks/) in
`/hooks` or **Settings → Hooks**. Trust only the definitions you reviewed.
The tested plugin declares `default_tools_approval_mode = "approve"` and can
run local code. Review [MCP tool approvals](https://developers.openai.com/codex/mcp/)
before using it. Keep trust hashes and approval choices on the target machine.
Do not copy plugin hooks into Serena's `hooks.json` or register a second MCP server.

In a fresh session, run `$ctx-doctor` and check Git Bash and duplicate hooks.
Try a Serena search, use `ctx_execute` to process a synthetic log, retrieve a
known line with `ctx_search`, then repeat the Serena search. Use `$ctx-stats`
to compare output sizes. See [verification](verification.md) for the tested scope.

### Other third-party skills and managed plugins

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

## Antigravity on WSL / Linux

Antigravity running in WSL (for example, Ubuntu) reads global customizations from
the Linux home directory (`~/.gemini/config/`), separate from a Windows-side
installation under `C:\Users\<user>\.gemini\`. Stdio MCP servers such as Serena
must also be installed in the Linux/WSL environment rather than reusing Windows
binaries or paths.

### 1. Install Serena in WSL / Linux

```bash
uv tool install serena-agent==1.7.0
which serena
serena context list
```

Confirm that `serena` resolves (typically `~/.local/bin/serena`) and that
`antigravity` appears in the built-in context list.

### 2. Configure Serena MCP

Back up any existing `~/.gemini/config/mcp_config.json` before editing it. Merge
the `serena` entry from
[`adapters/antigravity/mcp_config.example.json`](../adapters/antigravity/mcp_config.example.json)
into `~/.gemini/config/mcp_config.json`, replacing `<HOME>` with the actual
absolute Linux home directory path (for example, `/home/<user>/.local/bin/serena`).

Key adapter choices:

- **Absolute command path**: Non-interactive MCP server launchers in WSL may not
  inherit `~/.local/bin` on `PATH`, and JSON does not expand `~` or `$HOME`.
- **`--context antigravity`**: Built into Serena 1.7.0; excludes basic file and
  shell tools already provided by Antigravity.
- **No `--project-from-cwd`**: The built-in `antigravity` context sets
  `single_project: true`, which disables `activate_project` when a project is
  bound at startup. Omitting it allows switching workspaces with
  `activate_project`.
- **`--open-web-dashboard false`**: Prevents repeated automatic browser launch
  attempts inside WSL when the MCP server starts.

If a reproduced TLS failure occurs under an inherited Conda/Miniforge
environment, add only the certificate environment overrides shown in
[`adapters/codex/serena-conda-tls.example.toml`](../adapters/codex/serena-conda-tls.example.toml)
under `"env"` for the `serena` server rather than disabling TLS verification.

### 3. Install selected local skills

Copy the desired local skill directories into Antigravity's global skills folder:

```bash
mkdir -p ~/.gemini/config/skills/commit-message ~/.gemini/config/skills/project-hygiene
cp skills/commit-message/SKILL.md ~/.gemini/config/skills/commit-message/SKILL.md
cp skills/project-hygiene/SKILL.md ~/.gemini/config/skills/project-hygiene/SKILL.md
```

Stop and compare before overwriting if a destination skill already exists.
Third-party skills remain reference-only; install them separately from their
upstream locations in [the catalog](catalog.md) and `manifest.json`.
`hooks/serena` is Codex-specific (Antigravity uses a different `hooks.json`
schema and Linux defaults to UTF-8), so do not copy Codex hook wiring into
Antigravity.

### 4. Verify in a fresh Antigravity session

Reload MCP servers (**Additional Options (`...`) > MCP Servers**) or start a new
Antigravity session. Inside a disposable project, prompt the agent to call
Serena's `activate_project` tool and perform a harmless semantic read, and test
invoking `commit-message` and `project-hygiene` before treating the integration
as verified.
