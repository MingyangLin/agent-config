# Third-party notices

The root MIT license covers repository-maintained material only. Merely listing
a dependency does not grant rights to its code, prompts, templates, or assets.
This first edition bundles no third-party skill or server payloads.

| Upstream | Used for | License evidence / treatment |
| --- | --- | --- |
| [oraios/serena](https://github.com/oraios/serena) | MCP server and hook policy | Installed distribution reports MIT; installed separately |
| [anthropics/skills](https://github.com/anthropics/skills) | canvas-design, doc-coauthoring, docx | Local canvas-design license is Apache-2.0; local docx is proprietary and excluded; doc-coauthoring terms not reviewed |
| [blader/humanizer](https://github.com/blader/humanizer) | Prose editing skill | Local MIT license credits Siqi Chen; reference only |
| [Orchestra-Research/AI-Research-SKILLs](https://github.com/Orchestra-Research/AI-Research-SKILLs) | ML paper workflow | Local skill header declares MIT and credits Orchestra Research; reference only |
| [openai/skills](https://github.com/openai/skills) | Historical hatch-pet source and system skill catalog | Per-skill terms; local hatch-pet is Apache-2.0; reference only |
| OpenAI client/plugin distribution | Desktop tools and managed plugins | Per-component terms; no binaries or caches redistributed |

Local `commit-message` files and the UTF-8 entry wrapper came from the user's
maintained setup. No earlier external base repository was recorded for these
local files. See [skill provenance](skills/commit-message/PROVENANCE.md).

Before vendoring any external component, identify its exact base, retain its
license and required notices, inspect supporting asset licenses, and document
local changes. Unknown license or revision fields must not silently become MIT
or `latest`.
