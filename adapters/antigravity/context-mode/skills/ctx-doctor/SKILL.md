---
name: ctx-doctor
description: Check that context-mode is installed and working, as a table.
---
Call the `ctx_doctor` tool on the `context-mode_context-mode` MCP server (via `call_mcp_tool` with `ServerName: "context-mode_context-mode"` and `ToolName: "ctx_doctor"`, or equivalent `ctx_doctor` tool) and show its table to the user unchanged. If a row failed, list the fixes it names, in order.
