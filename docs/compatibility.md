# Compatibility

| Component | Current Codex/Windows baseline | Antigravity / WSL (Linux) | Other clients / systems |
| --- | --- | --- | --- |
| Response style | Matched against local Codex instructions; behavior untested | Reusable in rules/instructions; not auto-installed | Potentially reusable |
| Commit-message instructions | Imported; static checks only; Agent behavior pending | Copied to `~/.gemini/config/skills/`; live invocation pending | Potentially reusable; no client validation |
| Project-hygiene instructions | Format and preparation checks; Agent behavior pending | Copied to `~/.gemini/config/skills/`; live invocation pending | Potentially reusable; no client validation |
| Serena MCP | Local package 1.7.0 and config inspected; fresh install pending | `1.7.0` installed via `uv tool`; built-in `antigravity` context verified via CLI; JSON template checked; live MCP calls pending | Requires each client's MCP configuration |
| UTF-8 wrapper | Stub-based tests; live reminder/lifecycle tests pending | Not used (Codex hook wiring; Linux defaults to UTF-8) | Python wrapper may be reusable; wiring unverified |
| Hook preparation helper | Windows command generation only | Not applicable (CLI rejects non-Windows hosts) | CLI rejects non-Windows hosts |
| Codex preference fragments | TOML syntax checked; target-client loading pending | Not applicable (Codex-specific) | Codex-specific |
| Client-managed plugins/node_repl/notify | Metadata only | Re-establish through Antigravity plugins/UI | Re-establish through the relevant client |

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
