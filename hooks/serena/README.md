# Serena hooks for Codex

The lifecycle commands and reminder policy belong to
[oraios/serena](https://github.com/oraios/serena), MIT, observed locally at 1.7.0.
This repository maintains only the UTF-8 entry wrapper and Codex wiring.

The wrapper imports `serena.hooks.hook_commands` using the Python interpreter
from Serena's own environment. It leaves normal stdout and `SystemExit`
decisions intact. On an exception it writes a traceback under
`CODEX_HOME/hook-errors` (or `~/.codex/hook-errors`) and exits with 1.
It does not explicitly record stdin or environment variables. Tracebacks can
still contain paths or upstream exception text; review logs before sharing.

`python scripts/prepare_codex.py --codex-home <target-home> --serena-python <path> --output dist/codex`
generates `hooks.json` with these events:

| Event | Matcher | Serena command |
| --- | --- | --- |
| PreToolUse | `Bash` | `remind --client=codex` via the wrapper |
| PreToolUse | `^mcp__serena__.*$` | same; allows reminder counters to reset |
| SessionStart | `startup\|resume` | `activate --client=codex` |
| SessionEnd | none | `cleanup --client=codex` |

The PreToolUse wrapper mirrors the local configuration. Lifecycle events use
`serena-hooks` from PATH. Move the generated wrapper to its final location before
merging the hook configuration; see [setup](../../docs/setup.md).

The host must expose the same event payloads and tool names. A similarly named
Claude Code hook is not proof of Codex compatibility. Wrapper tests use a stub
Serena module. A separate [Codex integration check](../../docs/verification.md)
exercised startup and reminders alongside Context Mode. The plugin supplies
its own hooks. Keep those out of the generated Serena file.
