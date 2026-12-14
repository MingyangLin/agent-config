# Third-party notices

The root MIT license covers repository-maintained material only. Merely listing
a dependency does not grant rights to its code, prompts, templates, or assets.
This first edition bundles no third-party skill or server payloads.

| Upstream | Used for | License evidence / treatment |
| --- | --- | --- |
| [oraios/serena](https://github.com/oraios/serena) | MCP server and hook policy | Installed distribution reports MIT; installed separately |
| [mksglu/context-mode](https://github.com/mksglu/context-mode) | Codex plugin for processing and searching tool output | [Elastic License 2.0](https://github.com/mksglu/context-mode/blob/c2cc3fafe45cf28cd3cbe707b96c59efe148126e/plugins/claude-code/LICENSE). Reference only. |
| [anthropics/skills](https://github.com/anthropics/skills) | canvas-design, doc-coauthoring, docx | Local canvas-design license is Apache-2.0; local docx is proprietary and excluded; doc-coauthoring terms not reviewed |
| [blader/humanizer](https://github.com/blader/humanizer) | Prose editing skill | Local MIT license credits Siqi Chen; reference only |
| [Orchestra-Research/AI-Research-SKILLs](https://github.com/Orchestra-Research/AI-Research-SKILLs) | ML paper workflow | Local skill header declares MIT and credits Orchestra Research; reference only |
| [cloudflare/security-audit-skill](https://github.com/cloudflare/security-audit-skill) | Security review of source code and changes | [MIT](https://github.com/cloudflare/security-audit-skill/blob/b76cf16b6b6b9d386f37ca15dbc8b4d292c9a7f6/LICENSE), Cloudflare, Inc. Reference only. |
| [openai/skills](https://github.com/openai/skills) | Historical hatch-pet source and system skill catalog | Per-skill terms; local hatch-pet is Apache-2.0; reference only |
| OpenAI client/plugin distribution | Desktop tools and managed plugins | Per-component terms; no binaries or caches redistributed |

Local `commit-message` files and the UTF-8 entry wrapper came from the user's
maintained setup. No earlier external base repository was recorded for these
local files. See [skill provenance](skills/commit-message/PROVENANCE.md).

Before vendoring any external component, identify its exact base, retain its
license and required notices, inspect supporting asset licenses, and document
local changes. Unknown license or revision fields must not silently become MIT
or `latest`.
