# Antigravity Adapters

On Linux, configure Serena in Antigravity's global MCP file
(`~/.gemini/config/mcp_config.json`). On Windows, install the native plugins
under `~/.gemini/config/plugins/<plugin>/`.

## 1. Serena MCP and Hooks

- [`plugin.example.json`](plugin.example.json): required native plugin manifest
  template for `~/.gemini/config/plugins/agent-config/plugin.json` using only
  valid top-level fields (`name`, `displayName`, `version`, `description`).
- [`mcp_config.example.json`](mcp_config.example.json): global MCP server
  fragment for Serena on Linux (uses an absolute `<HOME>/.local/bin/serena`
  placeholder, `--context antigravity`, `--open-web-dashboard false`, and omits
  `--project-from-cwd`).
- [`serena-plugin.mcp_config.example.json`](serena-plugin.mcp_config.example.json):
  native plugin MCP server fragment for Serena on Windows (uses `serena` on
  `PATH`, `--context antigravity`, `--open-web-dashboard false`, and omits
  `--project-from-cwd` because Serena's `antigravity` context sets
  `single_project: true`, which would disable `activate_project` if startup
  `cwd` matched a project).
- [`hooks.json`](hooks.json) and
  [`scripts/serena_antigravity_hook.py`](scripts/serena_antigravity_hook.py):
  Antigravity native camelCase lifecycle hooks, since upstream `serena-hooks`
  does not yet support `--client=antigravity`.

| Event | Behavior |
| --- | --- |
| `SessionStart` | Checks whether `cwd` / `workspacePaths[0]` contains `.serena/project.yml` or `.git`; if so, injects a `systemMessage` via `injectSteps` prompting the agent to call `agent-config_serena` (`activate_project` and `initial_instructions`). |
| `PostToolUse` | Tracks consecutive `read_file`, `run_command`, `grep_search`, and `find_by_name` calls per `conversationId` and resets the counter on any Serena MCP call. Leaves non-Serena `call_mcp_tool` calls (such as Context Mode) and file/search calls targeting paths outside `project_dir` (such as external skill docs like `security-audit` or temporary diff-review packets) uncounted, and always returns `{}`. |
| `PreInvocation` | When the consecutive non-Serena count reaches `SERENA_HOOK_REMIND_THRESHOLD` (default `3`), injects a `systemMessage` reminding the agent to prefer Serena symbolic tools and resets the counter. |

### Installation (Windows `agent-config` plugin)

Create `~/.gemini/config/plugins/agent-config/` and copy:

- [`plugin.example.json`](plugin.example.json) -> `plugin.json` (required for
  Antigravity plugin discovery; keep only valid top-level manifest fields)
- [`serena-plugin.mcp_config.example.json`](serena-plugin.mcp_config.example.json)
  -> `mcp_config.json`
- [`hooks.json`](hooks.json) -> `hooks.json`
- [`scripts/serena_antigravity_hook.py`](scripts/serena_antigravity_hook.py) ->
  `scripts/serena_antigravity_hook.py`
- Local skills from [`skills/commit-message/`](../../skills/commit-message/) and
  [`skills/project-hygiene/`](../../skills/project-hygiene/) (plus any optional
  pinned upstream third-party skills such as `security-audit`) into
  `~/.gemini/config/plugins/agent-config/skills/`.

See [Antigravity on Linux](../../docs/setup.md#antigravity-on-linux) for global
MCP setup or [Antigravity on Windows](../../docs/setup.md#antigravity-on-windows)
for native plugin setup.

## 2. Context Mode Adapter (separate `context-mode` plugin)

See [`context-mode/README.md`](context-mode/README.md) for the standalone
Antigravity adapter (`~/.gemini/config/plugins/context-mode/`), which pairs with
an unmodified upstream Context Mode 2.2.20 bundle and coexists with Serena.
