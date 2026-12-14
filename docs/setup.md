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

## Antigravity on Linux

Antigravity reads its global configuration from `~/.gemini/config/`. Install
Serena in the same Linux environment that runs the MCP server.

> **WSL only.** The Linux home directory is separate from the Windows user
> profile. If Antigravity runs in WSL, edit `~/.gemini/config/mcp_config.json`
> inside the distribution and use the Linux path to Serena. The Windows
> installation keeps its own settings under `C:\Users\<user>\.gemini\`.

### 1. Install Serena on Linux

```bash
uv tool install serena-agent==1.7.0
command -v serena
serena context list
```

Confirm that `serena` resolves (typically `~/.local/bin/serena`) and that
`antigravity` appears in the built-in context list.

### 2. Configure Serena MCP

Back up any existing `~/.gemini/config/mcp_config.json` before editing it. Merge
the `serena` entry from
[`adapters/antigravity/mcp_config.example.json`](../adapters/antigravity/mcp_config.example.json)
into `~/.gemini/config/mcp_config.json`. Set `command` to the absolute path
reported by `command -v serena`. For example, if Serena is installed under
`~/.local/bin`, replace `<HOME>` in the template with your Linux home directory
to get a path such as `/home/<user>/.local/bin/serena`.

- **An absolute executable path** works even when the launcher omits
  `~/.local/bin` from `PATH`. JSON does not expand `~` or `$HOME`.
- **`--context antigravity`** excludes basic file and shell tools already
  provided by Antigravity. Serena 1.7.0 includes this context.
- **Omitting `--project-from-cwd`** keeps `activate_project` available for
  switching workspaces. The `antigravity` context sets `single_project: true`,
  which disables that tool if a project is bound at startup.
- **`--open-web-dashboard false`** prevents Serena from opening a browser
  each time the MCP server starts.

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

## Antigravity on Windows

Antigravity discovers global native plugins under
`~/.gemini/config/plugins/<plugin>/`. Keep third-party bundles in separate
plugins when they have independent lifecycles so they can be toggled without
disabling unrelated skills or MCP servers.

Runtime prerequisites on `PATH`:

- **Python 3.10+** on `PATH` for `serena_antigravity_hook.py` (standard library
  only; invoked with `python -X utf8`).
- **Node.js 24.15+** (with built-in `node:sqlite`) and **Git for Windows** for
  the `context-mode` plugin (also satisfies Node.js 18+ and Git required by
  `security-audit` helper scripts).

### 1. `agent-config` plugin (Serena MCP, Serena hooks, and skills including `security-audit`)

1. Create `~/.gemini/config/plugins/agent-config/` and copy
   [`adapters/antigravity/plugin.example.json`](../adapters/antigravity/plugin.example.json)
   to `~/.gemini/config/plugins/agent-config/plugin.json`. Antigravity requires
   a valid `plugin.json` manifest at the plugin root to discover a native
   plugin; keep only valid top-level manifest fields (`name`, `displayName`,
   `version`, `description`) in `plugin.json` while placing MCP servers, hooks,
   and skills in their sibling files/directories.
2. Copy [`adapters/antigravity/serena-plugin.mcp_config.example.json`](../adapters/antigravity/serena-plugin.mcp_config.example.json)
   to `~/.gemini/config/plugins/agent-config/mcp_config.json`, plus
   [`adapters/antigravity/hooks.json`](../adapters/antigravity/hooks.json) and
   [`adapters/antigravity/scripts/serena_antigravity_hook.py`](../adapters/antigravity/scripts/serena_antigravity_hook.py)
   (into `scripts/`).
   Omit `--project-from-cwd` when using `--context antigravity` (Serena's
   built-in `antigravity` context sets `single_project: true`, which disables
   `activate_project` if startup `cwd` matches a project) and pass
   `--open-web-dashboard false`.
3. Copy the repository's local skills (`skills/commit-message/` and
   `skills/project-hygiene/`) into
   `~/.gemini/config/plugins/agent-config/skills/`. Optionally install
   third-party skills from their pinned upstream revisions in
   [the catalog](catalog.md#third-party-skills) — for `security-audit`, copy
   all 75 files at the pinned revision to
   `~/.gemini/config/plugins/agent-config/skills/security-audit/`. Verify
   Node.js 18+ and Git are on `PATH`.
4. Note Antigravity and Windows limits for `security-audit`:
   - Single-agent guidance, threat-model draft, and diff-review workflows
     (`advise.cjs`, `diff-review/build-packet.cjs`, `diff-review/gate.cjs`,
     `validate-findings.cjs`, `validate-coverage-ledger.cjs`) run locally with
     Node.js and Git. Note that `diff-review/build-packet.cjs --head WORKTREE`
     writes its review packet outside the repository (often > 16 KB); when
     Context Mode is also enabled, read that packet with ranged `read_file`
     (`StartLine`/`EndLine`) or `ctx_execute`.
   - `delegate/run-agents.cjs` has built-in presets for `opencode`, `claude`,
     `codex`, and generic `command`, with no `antigravity` preset; its upstream
     test suite also assumes POSIX shell scripts. `delegate/omp-source.py` is
     POSIX/OMP-only (`os.O_DIRECTORY` fails on Windows).
   - Full multi-agent unit-review and six-phase audits require isolated
     read-only or scratch-only reviewers verified by `DELEGATION.md`'s
     self-test. Do not assume Antigravity's default subagents provide tool,
     MCP, or filesystem isolation.

### 2. Separate `context-mode` plugin

Upstream Context Mode 2.2.20 lists Antigravity under `UNSUPPORTED_HOSTS`: its
MCP server can run, but host configuration and hooks are not natively
supported. Use the adapter in
[`adapters/antigravity/context-mode/`](../adapters/antigravity/context-mode/README.md)
with an unmodified upstream 2.2.20 bundle:

1. Create `~/.gemini/config/plugins/context-mode/` and copy the unmodified
   upstream Context Mode 2.2.20 directory into
   `~/.gemini/config/plugins/context-mode/vendor/context-mode/`. Verify all 37
   entries in `SHA256SUMS` match.
2. Copy from `adapters/antigravity/context-mode/`:
   - `plugin.example.json` -> `plugin.json`
   - `mcp_config.example.json` -> `mcp_config.json`
   - `hooks.json` -> `hooks.json`
   - `scripts/context_mode_mcp_launcher.mjs` and
     `scripts/context_mode_antigravity_hook.mjs` -> `scripts/`
   - `skills/ctx-doctor/`, `skills/ctx-stats/`, `skills/ctx-upgrade/` -> `skills/`
3. Do **not** merge Context Mode's hooks or MCP entry into the `agent-config`
   plugin, and do **not** hand-edit `~/.gemini/config/config.json` (manage
   enable/disable from the Customizations UI).

Issues encountered during real Antigravity Windows setup and handled by the
adapter:

- **Plugin `cwd` and missing MCP `roots` (`NO_PROJECT`)**: Antigravity spawns
  plugin MCP servers with `cwd` set to the plugin directory and uses stateless
  `server/discover` without advertising MCP `roots`. Running `server.mjs`
  directly fails every tool call with `NO_PROJECT`. The hook adapter records
  each conversation's `cwd` and `conversationId` in
  `${PLUGIN_DATA}/active-workspace.json` (or `<os.tmpdir()>/context-mode-antigravity/active-workspace.json`
  when `PLUGIN_DATA` is unset), and `context_mode_mcp_launcher.mjs` reads that
  same state file and injects `_meta["codex/sandbox-state-meta"].sandboxCwd`
  and `_meta.sessionId` on `tools/call` (also forcing a workspace refresh right
  before `call_mcp_tool(ServerName="context-mode_context-mode")` so switching
  workspaces on one global MCP server works).
- **Scoop `git.exe` shim and stale Antigravity `PATH`**: Even after putting
  `<Git root>\cmd` ahead of Scoop shims in Windows User `PATH`, an already
  running Antigravity instance keeps its old `PATH` until fully restarted.
  `context_mode_mcp_launcher.mjs` detects when the first `git.exe` on `PATH`
  lacks a sibling `bin/bash.exe` and prepends the real Git `cmd` directory for
  the child MCP server. Restart Antigravity as well so shell commands inherit
  the updated User `PATH`.
- **`PostToolUse` 10 KB pre-truncation, non-zero exit codes, and consistent `--agent qwen`**:
  Although live Antigravity `PostToolUse` stdin does include `result` (and
  supports `overwriteResult`), Antigravity pre-truncates `result` at 10,240
  bytes (spilling full output to `.system_generated/steps/<N>/output.txt`).
  Even though upstream Context Mode 2.2.20 triggers `PostToolUse` replacement
  above 4,096 bytes (`OUTPUT_CAP` is 16,384 bytes for `PreToolUse` one-read
  limits), using `--agent gemini` would index incomplete middle-truncated
  previews above 10 KB and skip `PreToolUse` shell redirection. In addition,
  Antigravity reports non-zero `run_command` exit codes inside `payload.result`
  (`Command exited with code <N>.`, optionally after its truncation preamble)
  with an empty `payload.error`, and Windows processes can emit negative signed
  32-bit exit codes (such as `-1`) that upstream `hook.mjs`'s unsigned ASCII
  digit parser would otherwise record as `exit_code = null`. Both
  `context_mode_antigravity_hook.mjs` and `context_mode_mcp_launcher.mjs`
  therefore delegate to upstream `--agent qwen`: `PreToolUse` enforces
  redirection for `curl`/`wget`, inline HTTP, noisy JVM builds, large unranged
  `read_file`, large single-file shell dumps, and `read_url_content`;
  `PostToolUse` parses the anchored Antigravity exit header, normalizes
  negative Windows exit codes to unsigned 32-bit integers in the `Exit code <N>`
  prefix, and routes non-zero exits to `PostToolUseFailure` (preserving the
  prefix even when `payload.error` is also populated) so `exit_code`, `toolerr`,
  and `ctx_resume` `open_errors` work accurately; and `ctx_stats` keeps MCP and
  hook accounting under one agent profile instead of splitting across `gemini`
  and `qwen`.
- **`PreInvocation` reactive-wakeup prompt deduplication**: When an Antigravity
  conversation resumes or wakes up reactively (for example after a subagent or
  background task notification), `PreInvocation` fires with `invocationNum: 0`
  while repeating the previous `lastUserInput`. The adapter records a per-
  conversation SHA-256 digest of the last journaled prompt in
  `${PLUGIN_DATA}/prompt-state/` (never persisting raw prompt text) and skips
  identical consecutive wakeups so `context.db` and `ctx_resume` are not
  polluted with duplicate prompts.
- **`PreToolUse` empty-stdout pass-through (critical)**: Live Antigravity
  `PreToolUse` treats valid empty JSON `"{}"` (missing/empty `decision`) as a
  **hard deny** (`tool call denied by pre-tool hook: `), blocking every matched
  tool call, whereas `{"decision": "allow"}` auto-approves calls and bypasses
  host permission prompts. Exiting `0` with **empty stdout (`""`)** passes
  through cleanly without overriding host permissions. The adapter only emits
  `{"decision": "deny"|"ask", "reason": "..."}` when upstream requests it, and
  emits empty stdout on all non-denied `PreToolUse` calls and parse failures.
- **Large skill files (`SKILL.md` > 16 KB) and multimodal reads**: Upstream
  `hook.mjs` denies unranged reads over 16,384 bytes (exempting only
  PNG/JPEG/GIF/WebP/PDF under `--agent qwen`), which would block reading
  `security-audit/SKILL.md` (37,237 bytes / ~36 KB), `humanizer/SKILL.md`
  (~33 KB), `ml-paper-writing/SKILL.md` (~37 KB), and Antigravity audio/video
  reads. The adapter resolves relative paths against `projectDir`, exempts
  `SKILL.md`, `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, client/workspace
  skill/rule/workflow directories (including `.agent/` and `.agents/`),
  `~/.gemini/antigravity/mcp/` (Antigravity MCP schemas and `instructions.md`,
  while keeping `~/.gemini/antigravity/brain/` non-exempt), and audio/video
  media extensions, rewrites upstream `ctx_*` call hints into single
  `call_mcp_tool(..., Arguments=...)` calls without malformed `)(` syntax, and
  rewrites upstream `with offset and limit` hints to
  `with StartLine and EndLine`. Meanwhile, `serena_antigravity_hook.py`
  excludes `read_file`/`grep_search`/`find_by_name` calls targeting paths
  outside `project_dir` so reading `security-audit` skill docs or external
  diff-review packets does not trigger false Serena reminders.
- **`ctx_upgrade` safety**: Upstream `ctx_upgrade` modifies host configuration
  for the delegated agent rather than updating an Antigravity plugin. The
  launcher blocks `ctx_upgrade` requests (and JSON-RPC batch arrays containing
  `ctx_upgrade`, returning standard JSON-RPC `-32600` errors for non-`tools/call`
  batch siblings while forwarding empty `[]` batches to the server) with an
  error pointing to the manual `vendor/context-mode/` update flow, drops
  `ctx_upgrade` notifications without an `id`, and
  `skills/ctx-upgrade/SKILL.md` directs users to check `ctx_doctor` and update
  manually.
- **Session snapshot for new MCP servers**: An already open Antigravity
  conversation snapshots its enabled MCP servers at session start. After
  installing or refreshing `context-mode_context-mode` (**Additional Options
  (`...`) > MCP Servers**), start a new conversation to invoke `ctx_doctor`,
  `ctx_execute`, `ctx_index`, `ctx_search`, `ctx_resume`, and `ctx_stats`.
  Expect `D3` and `D5` in `ctx_doctor` to report `WARN` (upstream Antigravity
  unsupported-host notice) while `D1`, `D2`, `D4`, `D5b`, `D6`, `D7`, `D8`,
  `D9`, `D10`, and `D11` pass.
