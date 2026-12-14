---
name: ctx-upgrade
description: Check context-mode version status and guide a safe manual upgrade on Antigravity.
---
Do **not** call `ctx_upgrade` directly in Antigravity: upstream Context Mode lists Antigravity as an unsupported host, and its upstream upgrade path writes host configuration for the delegated agent rather than updating Antigravity's plugin bundle.

Instead:
1. Call `ctx_doctor` on `context-mode_context-mode` (via `call_mcp_tool` with `ServerName: "context-mode_context-mode"` and `ToolName: "ctx_doctor"`) and show the `D1 version` row and full table to the user.
2. If a newer upstream release is available, instruct the user to update the upstream `context-mode` bundle (for example via Codex's marketplace or npm package), verify its `SHA256SUMS`, replace `~/.gemini/config/plugins/context-mode/vendor/context-mode/`, refresh the `context-mode_context-mode` MCP server, and re-run `ctx_doctor`.
