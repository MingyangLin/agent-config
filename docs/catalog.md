# Component catalog

[Home](../README.md) · [简体中文首页](../README.zh-CN.md)

`manifest.json` is a repository-specific catalog, not
a client configuration format or a complete dependency lock.

## Local components

- **project-hygiene**: locally authored skill for architecture-aware file placement
  and cleanup of disposable task outputs within project development and management
  rules, which take precedence over its defaults. Preserves maintained tests, deliverables,
  user files, and needed diagnostics. Supports automatic selection and explicit
  invocation; it is not an after-edit hook or background watcher.
  Instructions and UI metadata are in English; the handoff follows the user's
  language and identifies file actions, retained candidates, and verification.
  Design references include the disposition ledger in
  [project-docs](https://github.com/asyrafhussin/agent-skills/blob/main/skills/project-docs/SKILL.md),
  entry-point checks and result reporting in
  [codebase-cleanup](https://github.com/CRangelP/codebase-cleanup/blob/main/SKILL.md),
  and explicit output contracts in
  [Anthropic skill-creator](https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md).
  These are conceptual references, not vendored instructions or dependencies;
  their full workflows, Git automation, and approval policies are not adopted.
- **commit-message**: local maintained skill, included unchanged. Its instructions
  distinguish staged, unstaged, and explicitly included untracked files; the
  default output is an English Conventional Commit. Earlier external ancestry
  is not recorded; see [provenance](../skills/commit-message/PROVENANCE.md).
- **serena-utf8-hook**: local wrapper around Serena's hook CLI implementation.
  Changes stream encoding and records exceptions; it does not implement Serena's
  reminder policy. See [hook notes](../hooks/serena/README.md).

## Third-party skills

| Skill | Upstream location | Local evidence | Public treatment |
| --- | --- | --- | --- |
| canvas-design | [anthropics/skills](https://github.com/anthropics/skills/tree/dbd4588f9e1033efb41dad4bef2f7947c8993d44/skills/canvas-design) | SKILL.md matches this revision; local Apache-2.0 license | Reference only |
| doc-coauthoring | [anthropics/skills](https://github.com/anthropics/skills/tree/dbd4588f9e1033efb41dad4bef2f7947c8993d44/skills/doc-coauthoring) | SKILL.md matches; no local per-skill license file | Reference only; review upstream terms |
| docx | [anthropics/skills](https://github.com/anthropics/skills/tree/main/skills/docx) | Local proprietary license; installed revision unknown | Payload excluded |
| humanizer | [blader/humanizer](https://github.com/blader/humanizer) | Local version 2.8.2, MIT; current upstream differs | Reference only; historical base unresolved |
| ml-paper-writing | [Orchestra-Research/AI-Research-SKILLs](https://github.com/Orchestra-Research/AI-Research-SKILLs/tree/773a52944ba4747a18bd4ae9ade53fff041adcbc/20-ml-paper-writing/ml-paper-writing) | SKILL.md matches this revision; header declares MIT | Reference only; supporting asset terms not audited |
| security-audit | [cloudflare/security-audit-skill](https://github.com/cloudflare/security-audit-skill/tree/b76cf16b6b6b9d386f37ca15dbc8b4d292c9a7f6/skills/security-audit) | Installed at this revision. All 75 file paths and contents match. | Reference only |
| hatch-pet | [openai/skills](https://github.com/openai/skills/tree/main/skills/.curated/hatch-pet) | SKILL.md blob matches; local Apache-2.0 license; explicitly disabled | Reference only; do not re-enable by default |

For `security-audit`, the comparison used the relative path and Git blob hash
of every file as installed. The skill requires Node.js 18 or later and Git.
See [Antigravity setup](setup.md#antigravity-on-windows) for Windows and
Antigravity delegation limits.
Other source comparisons cover only `SKILL.md` after normalizing CRLF to LF.
Those checks leave the original installation revision and supporting files unverified.

The OpenAI skills catalog currently marks itself deprecated and links to its
successor distribution. Resolve current installation through the official client
and upstream documentation instead of assuming historical instructions still work.

## MCP and runtime integrations

- [Serena](https://github.com/oraios/serena): installed Python package reports
  `serena-agent==1.7.0`. The upstream `v1.7.0` tag resolves to
  `949a27ef1e5fda1a6e7b561e777bcece345c6ffd`; no exact installed Git revision
  was available. The public template uses PATH instead of local Scoop paths.
- **node_repl**: local MCP entry points into the desktop application's versioned
  runtime and depends on client IPC environment variables. Reconfigure through
  the desktop app; no executable, IPC values, or runtime paths are exported.
- **turn-ended notification**: local command is desktop-owned. It is recorded as
  an integration, not distributed as a standalone hook.

## Context Mode

The [upstream marketplace](https://github.com/mksglu/context-mode/blob/c2cc3fafe45cf28cd3cbe707b96c59efe148126e/.agents/plugins/marketplace.json)
maps `context-mode@context-mode` to `plugins/claude-code`. Its
[Codex manifest](https://github.com/mksglu/context-mode/blob/c2cc3fafe45cf28cd3cbe707b96c59efe148126e/plugins/claude-code/.codex-plugin/plugin.json)
provides the MCP server, four hooks and three skills. The repository records
version 2.2.20 by reference. See [Windows setup](setup.md#context-mode-on-windows).

Use Serena for code navigation and edits. Context Mode can process large logs,
index output and retrieve specific lines. Both inspect shell calls. The tested
[plugin matchers](https://github.com/mksglu/context-mode/blob/c2cc3fafe45cf28cd3cbe707b96c59efe148126e/plugins/claude-code/.codex-plugin/hooks.json)
cover shell commands, patches and Context Mode tools, leaving Serena MCP calls
outside those matchers. Keep indexes, session data and plugin caches local.
For Antigravity on Windows (where upstream Context Mode marks Antigravity
unsupported), see the repository-maintained adapter in
[`adapters/antigravity/context-mode/`](../adapters/antigravity/context-mode/README.md)
and [Antigravity setup](setup.md#antigravity-on-windows).

## Client-managed skills and plugins

The local `.system` skill directory contains `imagegen`, `openai-docs`,
`skill-creator`, and `skill-installer`. These remain client-managed.

The local TOML also enables the following client-managed plugins.

| Marketplace | Enabled plugin IDs |
| --- | --- |
| openai-primary-runtime | documents, pdf, spreadsheets, presentations, template-creator |
| openai-bundled | browser, computer-use, codex-app-tools, unified-computer-use, chrome, visualize |

These are observed configuration identifiers, not portable package coordinates
or proof of current account access. Install available equivalents through the
client's plugin UI; reconnect external accounts separately. Do not copy plugin
caches into this repository.

Other cached package directories were present for GitHub, Gmail, Google Calendar,
Google Contacts, Google Drive, Linear, OpenAI Developers, OpenAI Templates,
Plugin Management, Sites, Slack, Work Pets, and writing style. Cache presence alone
does not establish that a plugin is enabled or its service is connected; these
are discovery notes, not an installation list.

## Selected preferences and exclusions

The optional preference fragment selects `gpt-6.3-astra` with `ultra` reasoning,
the default service tier, and a pragmatic tone. It enables memories and hooks
and disables automatic daemon startup. Check model availability in the target client.

The desktop client opens local URLs in its in-app browser and other links in an
external browser. It prompts before browser downloads and displays context usage
and ambient suggestions. Set these preferences in the desktop client.

Project trust grants, sandbox/approval choices, writable roots, desktop executable
paths, appearance palettes, hooks approval state, plugin cache locations, account
connections, and all session/memory data are intentionally not exported.
