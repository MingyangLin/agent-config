# Verification scope

The public collection records validation conclusions. Validation scripts and
fixtures are kept locally; changes require revalidation of the affected scope.

| Component / check | Result and limits |
| --- | --- |
| Response style | The file matches the local Codex instructions after newline normalization. The same four rules were saved in ChatGPT and Codex Cloud. Response behavior across agents was not tested. |
| Catalog and examples | Component fields, paths, TOML syntax, import fingerprints, and local documentation links passed checks |
| Configuration sync | The optional model, reasoning, service tier, feature and memory settings match the selected local values. Both included skills and the Serena wrapper match their installed files after newline normalization. |
| Preparation helper | Tests covered output isolation, existing-file protection, final paths and quoting. A temporary build also verified the selected preferences, both skill copies and Serena wiring without per-tool approval overrides or a duplicate Context Mode server. |
| UTF-8 hook wrapper | Unicode handling, policy exit codes, and exception logging passed tests with a stub Serena module |
| Public-data review | The local scanner checks files, staged blobs and reachable history for credential patterns. Publication checks also cover author and committer emails in the outgoing history. |
| Commit privacy checks | This checkout uses local Git hooks to check staged files, the commit message and Git identities. New clones require their own hook setup. |
| Commit-message format | Skill format validation passed; Agent behavior remains pending |
| Project-hygiene | See component manifest for format and preparation checks; independent Agent behavior and automatic selection remain unverified |
| Security-audit | All 75 installed files matched the paths and raw Git blob hashes in the [pinned skill directory](catalog.md#third-party-skills). Node.js and Git were available. Codex discovery and audit behavior remain untested. |
| Source attribution | Selected upstream instruction files matched; scope and unknowns are recorded per component |
| Live integration | Fresh Codex configuration loading, real hook delivery, and complete environment setup remain pending |
| Antigravity WSL MCP adapter | Template JSON syntax and local doc links passed checks; `serena-agent==1.7.0` installed on WSL Ubuntu and built-in `antigravity` context (`single_project: true`, excluded tools) inspected via CLI/YAML. Live Antigravity MCP server connection and `activate_project` tool calls remain pending. |
| Antigravity WSL skills | `commit-message` and `project-hygiene` `SKILL.md` files copied to `~/.gemini/config/skills/` on WSL Ubuntu and read back. Live Antigravity skill discovery and invocation remain pending. |

These results apply to the reviewed component contents. An installed version
does not prove successful integration. TOML parsing does not validate Codex's
configuration loader; stub tests do not establish live Serena or Codex behavior.
Secret-pattern checks are not a guarantee that every kind of sensitive data is
detected. Git history must be reviewed separately before publication, including
older file contents and commit author/time metadata.

## Context Mode and Serena

The live integration row above concerns a clean deployment of the public
templates. These checks used an existing Windows installation.

- All 37 entries in the marketplace bundle's `SHA256SUMS` matched the installed
  Context Mode 2.2.20 files. All 12 `ctx_doctor` checks passed, including hook
  delivery, duplicate detection and Git Bash discovery.
- Serena searches worked before and after Context Mode calls. Git Bash,
  PowerShell, batch execution and current-session recall worked. Search recovered
  two known records omitted from the preview of a 3,000-line synthetic log.
- A local test with scripted model responses exercised both sets of startup
  and pre-tool hooks. Context Mode blocked a large read and Serena flagged
  repeated source reads. A subsequent ordinary command completed.

Serena SessionEnd cleanup, restores across restarts and behavior on other
clients remain unverified.
