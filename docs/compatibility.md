# Compatibility

| Component | Current Codex/Windows baseline | Antigravity (Linux) | Antigravity (Windows) | Other clients / systems |
| --- | --- | --- | --- | --- |
| Response style | Matched against local Codex instructions; behavior untested | Reusable in rules/instructions; not auto-installed | Reusable in rules/instructions; not auto-installed | Potentially reusable |
| Commit-message instructions | Imported; static checks only; Agent behavior pending | Copied to `~/.gemini/config/skills/`; live invocation pending | Loaded via `agent-config` plugin; live invocation pending | Potentially reusable; no client validation |
| Project-hygiene instructions | Format and preparation checks; Agent behavior pending | Copied to `~/.gemini/config/skills/`; live invocation pending | Loaded via `agent-config` plugin; live invocation pending | Potentially reusable; no client validation |
| Security-audit skill | Pinned upstream 75-file match; Codex discovery and audit behavior untested | Not installed in the Linux test environment | Loaded via `agent-config` plugin (37 KB `SKILL.md` and companion docs readable with Context Mode exemption); single-agent scripts (`advise.cjs`, `diff-review/build-packet.cjs`, `gate.cjs`, validators, `scan-deps.cjs`) run on Windows Node.js + Git (use ranged `read_file` or `ctx_execute` on >16 KB external packets when Context Mode is active); no `antigravity` preset in `delegate/run-agents.cjs`, `delegate/omp-source.py` is POSIX-only, and full multi-agent isolation requires an explicit `DELEGATION.md` self-test | Agent-neutral single-agent workflows; multi-agent delegation requires a supported harness |
| Serena MCP | Local package 1.7.0 and config inspected; fresh install pending | `1.7.0` installed via `uv tool`; built-in `antigravity` context verified via CLI; JSON template checked; live MCP calls pending | Ready via `agent-config_serena` plugin with `--context antigravity --open-web-dashboard false` (omit `--project-from-cwd`); live `activate_project` and `get_current_config` verified | Requires each client's MCP configuration |
| UTF-8 wrapper / Serena hooks | Stub-based tests; live reminder/lifecycle tests pending | Not used (Codex hook wiring; Linux defaults to UTF-8) | Uses native Python hook adapter [`adapters/antigravity/scripts/serena_antigravity_hook.py`](../adapters/antigravity/scripts/serena_antigravity_hook.py) (`SessionStart`, `PostToolUse`, `PreInvocation` verified live; ignores non-Serena MCP calls and external file/search paths outside `project_dir`) | Python wrapper may be reusable; wiring unverified |
| Context Mode 2.2.20 | Coexisted with Serena 1.7.0 in Windows Codex (MCP, hooks, skills) | Not installed in the Linux test environment | Upstream lists Antigravity as unsupported (`D3`/`D5` `WARN`); adapted via [`adapters/antigravity/context-mode/`](../adapters/antigravity/context-mode/README.md) (MCP workspace/session bridge, Scoop Git Bash PATH fix, unified `--agent qwen` MCP + hooks, `PreToolUse` enforcement with empty-stdout pass-through and skill/media exemptions, `PostToolUse` non-zero exit & result journaling despite 10 KB pre-truncation, `PreInvocation` reactive-wakeup prompt dedup, `ctx_upgrade` guard). Live restarted `--agent qwen` `ctx_doctor`/`ctx_execute`/`ctx_index`/`ctx_search`/`ctx_resume` (including across a full app restart)/`ctx_stats`/`ctx_upgrade` guard, `PreToolUse` denials, `PostToolUse` `toolerr` capture, and multi-turn main-session reactive-wakeup prompt dedup verified alongside Serena | Requires client-specific integration where unsupported upstream |
| Hook preparation helper | Windows command generation only | Not applicable (CLI rejects non-Windows hosts) | Not applicable (Codex-specific) | CLI rejects non-Windows hosts |
| Codex preference fragments | TOML syntax checked; target-client loading pending | Not applicable (Codex-specific) | Not applicable (Codex-specific) | Codex-specific |
| Client-managed plugins/node_repl/notify | Metadata only | Re-establish through Antigravity plugins/UI | Re-establish through Antigravity plugins/UI | Re-establish through the relevant client |

See the [verification notes](verification.md) for the Linux test environment
and the checks that still require a live Antigravity session.

Do not equate a matching hook name across clients with compatible payloads,
tool matchers, blocking decisions, or exit-code interpretation. Translate and
test each adapter independently.

## Existing Windows installation

The pending checks above apply to a fresh deployment of the templates.
On an existing installation, [Context Mode 2.2.20](setup.md#context-mode-on-windows)
and Serena 1.7.0 ran together. Project searches, shell execution, startup
and reminders worked in Codex. See the [session checks](verification.md#context-mode-and-serena)
for coverage and limits.

The test environment used Codex CLI 0.177.4, uv 0.13.15 and Node.js 26.15.0.
Check model and reasoning support on each target client.
