# agent-config

**English** | [简体中文](README.zh-CN.md)

My Agent configuration and workflow collection: locally maintained skills,
MCP setup, hooks, and selected Codex preferences, with upstream attribution.
The primary setup is Codex on Windows. Antigravity adapters cover Serena MCP
on Linux and native plugins for Serena MCP, hooks, and Context Mode on Windows.
Other clients have not yet been tested.

## What's here

| Component | Purpose | Distribution |
| --- | --- | --- |
| [Response style](instructions/response-style.md) | Give direct answers, correct errors, and state uncertainty | Copy the four rules into custom instructions or an existing agent instruction file |
| [Commit Message](docs/commit-message.md) | Inspect Git changes and draft a commit message without changing the repository | Included local skill |
| [Project Hygiene](skills/project-hygiene/SKILL.md) | Follow project rules, organize files, clean disposable outputs, and report file changes | Included local skill |
| [Serena MCP (Codex)](adapters/codex/serena.example.toml) | Semantic code tools using the upstream Serena server on Codex | Configuration fragment; install upstream separately |
| [Serena MCP (Antigravity on Linux)](adapters/antigravity/mcp_config.example.json) | Use Serena's `antigravity` context for semantic code tools | JSON configuration fragment. Install Serena separately. |
| [Serena hooks](hooks/serena/README.md) | UTF-8 wrapper and Codex lifecycle/reminder wiring | Wrapper included; policy implemented upstream |
| [Context Mode](docs/setup.md#context-mode-on-windows) | Process large command outputs locally and search them alongside Serena | Optional Codex plugin installed from its upstream marketplace; [Antigravity adapter](adapters/antigravity/context-mode/README.md) included |
| [Antigravity adapters](adapters/antigravity/README.md) | Configure Serena MCP on Linux or native plugins for Serena MCP, hooks, and Context Mode on Windows | Local adapters included. Install upstream components separately. |
| [Codex preferences](adapters/codex/preferences.example.toml) | Selected model, memory, and workflow preferences | Optional fragment |
| [Third-party catalog](docs/catalog.md) | Skills and client-managed plugins used in the local setup | References and status; third-party payloads are not bundled |

## Open-source scope and attribution

Repository-maintained code, configuration, and documentation use the [MIT license](LICENSE).
This does **not** re-license third-party skills, servers, plugins, or assets.
Each external component retains its own terms; see [third-party notices](THIRD_PARTY_NOTICES.md).

[`manifest.json`](manifest.json) records upstream repositories, paths, revisions
where established, local changes, and verification scope. Unknown versions remain
unknown. A matching skill instruction file does not prove that its entire asset
tree is identical to upstream. The local `docx` payload is excluded because its
license restricts redistribution; client-owned desktop executables are also excluded.

Authentication, conversations, memories, logs, project trust lists, personal
paths, and desktop runtime state are kept out of this repository. Permission
settings from the local machine are not applied as public defaults.

## Repository layout

```text
agent-config/
├── manifest.json           # Component provenance and observed versions
├── instructions/           # Reusable instructions for agents
├── skills/                 # Locally maintained skill payloads
├── hooks/                  # Local wrappers and integration notes
├── adapters/               # Optional client-specific configuration and hook adapters
│   ├── codex/              # Codex TOML fragments
│   └── antigravity/        # Antigravity Linux MCP fragment and Windows plugin adapters
├── scripts/                # Offline configuration preparation
├── docs/                   # Catalog, setup, compatibility, validation
├── THIRD_PARTY_NOTICES.md
└── LICENSE
```

Skills describe workflows, MCP entries connect external servers, and hooks
react to client events. Client-specific wiring belongs in `adapters/`; upstream
implementations remain upstream unless explicitly included with their notices.

## Getting started

Read [setup and configuration](docs/setup.md) before selecting components.
Python 3.11+ is sufficient for the repository helpers; Serena has its own runtime
requirements. The offline preparation helper emits reviewable files and never
installs dependencies or merges a live configuration:

```powershell
python scripts/prepare_codex.py --codex-home "$HOME/.codex" --serena-python "<Serena environment>/Scripts/python.exe" --output dist/codex
```

Use an actual interpreter path, not the placeholder above. Review the generated
files before following the manual copy/merge steps. Hooks are optional.
Third-party skills have upstream links and pinned references where available
in the [catalog](docs/catalog.md); their installation is separate.

## Status and development

The [verification notes](docs/verification.md) cover helper tests, checks
of Serena and Context Mode in the same Windows Codex session, and live Windows
Antigravity plugin discovery, MCP tool calls, and hook enforcement alongside
Serena. Clean installations, live Antigravity MCP calls on Linux, and
systematic tests of skill selection remain pending. The
[compatibility table](docs/compatibility.md) separates component portability
from actual client validation.

Validation tools and fixtures are maintained locally rather than published
in this configuration collection. Revalidate affected components after changes.

Commit routine changes on the current branch and use a separate branch for
substantial changes. Every commit requires a privacy check. The maintainer
handles code review and merging. See [contributing](CONTRIBUTING.md).

## References

Organization draws on [ECC](https://github.com/affaan-m/ECC),
[Superpowers](https://github.com/obra/superpowers), and
[Claude Code Hooks Mastery](https://github.com/disler/claude-code-hooks-mastery).
These are structural references, not bundled dependencies. Current skill guidance:
[OpenAI Build skills](https://developers.openai.com/plugins/build/skills).
