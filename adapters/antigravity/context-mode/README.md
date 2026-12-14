# Context Mode Adapter for Antigravity

This directory contains repository-maintained glue (MIT) for running an
unmodified upstream [Context Mode](https://github.com/mksglu/context-mode)
2.2.20 bundle (Elastic License 2.0, installed separately) as a standalone
Antigravity plugin at `~/.gemini/config/plugins/context-mode/`.

No third-party Context Mode payload is stored in this repository.

## Why an adapter is needed

Upstream Context Mode 2.2.20 explicitly classifies Antigravity under
`UNSUPPORTED_HOSTS`: its MCP server runs, but host config and hooks are not
natively integrated. Live installation and testing in Antigravity on Windows
surfaced several protocol and environment gaps solved by the two adapter scripts
here:

1. **Workspace resolution (`NO_PROJECT`)**: Antigravity starts plugin MCP
   servers with `cwd` set to the plugin directory and uses stateless
   `server/discover` + `tools/list` without MCP `roots` capability. Running
   upstream `server.mjs` directly fails with `NO_PROJECT`. The hook adapter
   records the current conversation's `cwd` and `conversationId` in
   `${PLUGIN_DATA}/active-workspace.json` (falling back to
   `<os.tmpdir()>/context-mode-antigravity/active-workspace.json` when
   `PLUGIN_DATA` is unset), and
   [`scripts/context_mode_mcp_launcher.mjs`](scripts/context_mode_mcp_launcher.mjs)
   reads that same path and injects `_meta["codex/sandbox-state-meta"].sandboxCwd`
   and `_meta.sessionId` into incoming `tools/call` JSON-RPC requests (and batch
   arrays) without editing `server.mjs`.
   This also supports switching workspaces across conversations on the same
   global MCP server process.
2. **Windows Scoop `git.exe` shim and stale host `PATH`**: Context Mode 2.2.20
   locates Git Bash relative to the first `git.exe` on `PATH`
   (`../bin/bash.exe` or `../../bin/bash.exe`). Even after updating Windows User
   `PATH`, an already running Antigravity instance keeps its startup `PATH`
   until fully restarted. The launcher inspects `PATH` (stripping Windows quotes)
   and prepends the real Git `cmd` directory (Scoop `apps/git/current/cmd`,
   `apps/git-with-openssh/current/cmd`, `SCOOP_GLOBAL`, `%ProgramData%\scoop`,
   `Program Files\Git\cmd`, or `%LOCALAPPDATA%\Programs\Git\cmd`) for the child
   MCP server when the first `git.exe` lacks a sibling `bin/bash.exe`.
3. **Antigravity hook schema, 10 KB `PostToolUse` truncation, and consistent `--agent qwen`**:
   Antigravity native plugin `hooks.json` uses top-level named hook maps and
   strict camelCase protojson payloads. Live probing showed that Antigravity's
   `PostToolUse` stdin **does** include `result` (and honors `overwriteResult`),
   **but** Antigravity pre-truncates `result` at 10,240 bytes (spilling full
   output to `.system_generated/steps/<N>/output.txt`). Although upstream
   Context Mode 2.2.20 triggers `PostToolUse` replacement above 4,096 bytes
   (`OUTPUT_CAP` is 16,384 bytes for `PreToolUse` one-read limits), delegating
   to `--agent gemini` would both index incomplete middle-truncated previews for
   outputs over 10 KB and skip `PreToolUse` shell redirection. Therefore both
   [`scripts/context_mode_antigravity_hook.mjs`](scripts/context_mode_antigravity_hook.mjs)
   and [`scripts/context_mode_mcp_launcher.mjs`](scripts/context_mode_mcp_launcher.mjs)
   delegate to upstream `--agent qwen`:
   - `PreToolUse` enforces redirection for `curl`/`wget`, inline HTTP, noisy JVM
     builds, large unranged `read_file`, large single-file shell dumps, and
     `read_url_content` before execution.
   - `PostToolUse` forwards `payload.result` as `tool_response` so session
     journaling (`ctx_resume`) captures real command outputs/errors. Because
     Antigravity reports non-zero `run_command` exits inside `payload.result`
     (`Command exited with code <N>.`, optionally after Antigravity's truncation
     preamble) rather than `payload.error`, the adapter parses that anchored
     header and translates non-zero exits to `PostToolUseFailure` with an
     `Exit code <N>` prefix (and prefixes exit `0` with `Exit code 0`),
     preserving that prefix even when `payload.error` is also populated and
     normalizing negative Windows signed 32-bit exit codes (such as `-1` or
     `-1073741510`) to unsigned 32-bit integers (`exitCode >>> 0`) in the header
     so upstream `hook.mjs`'s unsigned ASCII digit parser records `exit_code`,
     `toolerr`, and `ctx_resume` `open_errors` accurately without letting
     arbitrary stdout spoof failures.
   - `PreInvocation` deduplicates identical consecutive `lastUserInput` values
     per `conversationId` using a SHA-256 digest in
     `${PLUGIN_DATA}/prompt-state/` (never storing raw prompt text) so
     Antigravity reactive wakeups with `invocationNum === 0` (or omitted zero in
     protojson) do not duplicate the same prompt in `context.db`.
   - Launching both `server.mjs` and `hook.mjs` with `--agent qwen` keeps MCP
     and hook accounting under a single agent in `ctx_stats` instead of
     splitting one Antigravity session across `gemini` and `qwen`.
4. **Antigravity `PreToolUse` empty-stdout pass-through (critical)**: Live
   testing in Antigravity revealed that emitting `"{}"` (empty JSON object with
   missing/empty `decision`) from a `PreToolUse` hook **hard-denies** the tool
   call (`tool call denied by pre-tool hook: `), blocking every matched tool
   call, while emitting `{"decision": "allow"}` auto-approves the tool call and
   bypasses host permission prompts. Exiting `0` with **empty stdout (`""`)**
   passes through cleanly under Antigravity's normal permission policy. The
   adapter therefore only emits `{"decision": "deny"|"ask", "reason": "..."}`
   when upstream requests it, and emits empty stdout on all non-denied
   `PreToolUse` calls and parse failures.
5. **Skill, rule, and multimodal read exemptions + Antigravity parameter hints**:
   Upstream `hook.mjs` blocks full-file reads over 16,384 bytes without a line
   range, which would block loading large skills such as
   `security-audit/SKILL.md` (37,237 bytes / ~36 KB), `humanizer/SKILL.md`
   (~33 KB), and `ml-paper-writing/SKILL.md` (~37 KB), as well as audio/video
   files supported by Antigravity's multimodal `read_file` (upstream `--agent qwen`
   only exempts PNG/JPEG/GIF/WebP/PDF). The hook adapter resolves relative read
   paths against `projectDir`, exempts `SKILL.md`, `AGENTS.md`, `GEMINI.md`,
   `CLAUDE.md`, client/workspace skill/rule/workflow directories (including
   `.agent/` and `.agents/`), `~/.gemini/antigravity/mcp/` (Antigravity MCP
   schemas and `instructions.md`, while keeping `~/.gemini/antigravity/brain/`
   non-exempt), and common audio/video extensions, rewrites upstream `ctx_*`
   call hints (both hyphen and underscore MCP prefixes) into single
   `call_mcp_tool(..., Arguments=...)` calls without `)(` syntax, and rewrites
   upstream `with offset and limit` read hints (for large external files such
   as `security-audit` diff-review packets) to `with StartLine and EndLine`.
6. **Guarding `ctx_upgrade`**: Upstream `ctx_upgrade` mutates host configuration
   for the delegated agent rather than updating an Antigravity plugin. The
   launcher blocks `ctx_upgrade` JSON-RPC requests (returning an error
   explaining the manual update path), drops `ctx_upgrade` notifications without
   an `id`, blocks JSON-RPC batch arrays containing `ctx_upgrade` (returning
   standard JSON-RPC `-32600` error objects for non-`tools/call` siblings while
   forwarding empty `[]` batches to `server.mjs`), and
   `skills/ctx-upgrade/SKILL.md` documents the safe manual workflow.
7. **Coexistence with Serena**: The hook map uses a distinct top-level key
   (`context-mode-antigravity`), never blocks `call_mcp_tool` or direct
   `.*context-mode.*` / `.*context_mode.*` tool calls, and only forces an
   `active-workspace.json` refresh for Context Mode tool calls. Serena's
   Antigravity hook ignores non-Serena `call_mcp_tool` calls and file/search
   calls targeting paths outside `project_dir`.

## Target plugin layout

```text
~/.gemini/config/plugins/context-mode/
├── plugin.json                                 # from plugin.example.json
├── mcp_config.json                             # from mcp_config.example.json
├── hooks.json                                  # from hooks.json
├── scripts/
│   ├── context_mode_mcp_launcher.mjs
│   └── context_mode_antigravity_hook.mjs
├── skills/
│   ├── ctx-doctor/SKILL.md
│   ├── ctx-stats/SKILL.md
│   └── ctx-upgrade/SKILL.md
└── vendor/
    └── context-mode/                           # unmodified upstream 2.2.20 bundle (37 files + SHA256SUMS)
```

Keep `vendor/context-mode/` unmodified so its upstream `SHA256SUMS` remains
verifiable. See [setup and configuration](../../../docs/setup.md#antigravity-on-windows)
for full installation and verification steps.
