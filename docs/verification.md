# Verification scope

The public collection records validation conclusions. Validation scripts and
fixtures are kept locally; changes require revalidation of the affected scope.
The Linux checks for Antigravity ran on Ubuntu under WSL. They did not cover
a native Linux installation.

| Component / check | Result and limits |
| --- | --- |
| Response style | The file matches the local Codex instructions after newline normalization. The same four rules were saved in ChatGPT and Codex Cloud. Response behavior across agents was not tested. |
| Catalog and examples | Component fields, paths, TOML/JSON syntax, import fingerprints, and local documentation links passed checks |
| Configuration sync | The optional model, reasoning, service tier, feature and memory settings match the selected local values. Both included skills and the Serena wrapper match their installed files after newline normalization. |
| Preparation helper | Tests covered output isolation, existing-file protection, final paths and quoting. A temporary build also verified the selected preferences, both skill copies and Serena wiring without per-tool approval overrides or a duplicate Context Mode server. |
| UTF-8 hook wrapper | Unicode handling, policy exit codes, and exception logging passed tests with a stub Serena module |
| Public-data review | The local scanner checks files, staged blobs and reachable history for credential patterns. Publication checks also cover author and committer emails in the outgoing history. |
| Commit privacy checks | This checkout uses local Git hooks to check staged files, the commit message and Git identities. New clones require their own hook setup. |
| Commit-message format | Skill format validation passed; Agent behavior remains pending |
| Project-hygiene | See component manifest for format and preparation checks; independent Agent behavior and automatic selection remain unverified |
| Security-audit | All 75 installed files matched the paths and raw Git blob hashes in the [pinned skill directory](catalog.md#third-party-skills). Node.js and Git were available. See [Antigravity on Windows](#antigravity-on-windows) for Windows plugin loading and script-check limits; Codex discovery and live Agent-driven audit behavior remain untested. |
| Source attribution | Selected upstream instruction files matched; scope and unknowns are recorded per component |
| Live integration | Fresh Codex configuration loading, real hook delivery, and complete environment setup remain pending |
| Antigravity MCP adapter (Linux) | The JSON template and local links passed validation. After installation of `serena-agent==1.7.0`, the CLI and YAML checks confirmed the built-in `antigravity` context, `single_project: true`, and the excluded tools. A live MCP connection and `activate_project` call remain unverified. |
| Antigravity skills (Linux) | The `commit-message` and `project-hygiene` `SKILL.md` files were copied to `~/.gemini/config/skills/` and read back. Live skill discovery and invocation remain unverified. |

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

## Antigravity on Windows

Checked on an existing Windows Antigravity installation alongside Serena 1.7.0
(`agent-config_serena`) with Node.js and Git for Windows installed via Scoop:

- **Plugin discovery and integrity**: `agent-config` (7 skills including
  `security-audit`, Serena hooks, `agent-config_serena`) and standalone
  `context-mode` (3 skills `ctx-doctor`/`ctx-stats`/`ctx-upgrade`, Context Mode
  hooks, `context-mode_context-mode`) loaded in a fresh Antigravity session.
  All 75 installed `security-audit` files matched the Codex source
  byte-for-byte, and all 37 `context-mode` entries matched `SHA256SUMS`.
- **Live Antigravity session (hooks + MCP coexistence)**:
  - Verified live `agent-config_serena` (`activate_project`,
    `initial_instructions`, `get_current_config`, `list_memories`,
    `SessionStart` and `PreInvocation` reminder hooks) alongside the
    restarted `--agent qwen` `context-mode_context-mode` MCP process
    (`ctx_doctor` reporting `agent qwen` with `D7` and `D11` Git Bash passing
    and expected `D3`/`D5` Antigravity `WARN`, `ctx_execute` across Git Bash,
    PowerShell, and JavaScript `CTX_FILE` reads including a 3,000-line /
    ~197 KB synthetic log reduced to a 405 B preview, `ctx_index` +
    `ctx_search` recovering both buried needles from that log, `ctx_stats`
    with all live MCP and hook events unified under `qwen`, `ctx_resume` both
    within a session and across a full Antigravity application restart
    reflecting prior prompts, indexed sources, hook-journaled edits, and
    failed shell commands, and the `ctx_upgrade` guard blocking mutation).
  - Verified live `PreToolUse`, `PostToolUse`, and `PreInvocation` behavior
    directly in Antigravity: `curl` and unranged >16 KB `read_file` calls
    (`manifest.json` at 20.5 KB, `docs/setup.md` at 23.3 KB, and a 43.9 KB
    file) were denied with rewritten single-call
    `call_mcp_tool(..., Arguments=...)` instructions (no `)(` syntax), while
    ordinary `git status`, ranged `read_file`, unranged reads of
    `security-audit/SKILL.md` (37,237 bytes), `DIFF-REVIEW.md` (25,558 bytes),
    and MCP schema files under `~/.gemini/antigravity/mcp/`, and both
    `agent-config_serena` and `context-mode_context-mode` MCP calls passed
    through cleanly via empty stdout (`""`). Also verified empirically that
    returning `"{}"` on `PreToolUse` hard-denies every matched tool call in
    Antigravity, that live `PostToolUse` delivers `payload.result`
    pre-truncated to 10,240 bytes, that translating Antigravity's
    `Command exited with code <N>.` header records exit `0` (`exit_code=0`),
    positive non-zero exits (`kind='toolerr'`, `ok=0`, `exit_code=1` and
    `exit_code=7`), and negative Windows exits (`exit -1` normalized to
    unsigned `exit_code=4294967295`) so failed commands surface live in
    `ctx_resume`, and that live multi-turn main-session `PreInvocation`
    reactive-wakeup prompt deduplication suppressed 3 consecutive async
    wakeups after writing the SHA-256-only `prompt-state` digest while
    recording the subsequent user prompt once (with 0 `hook-errors` logs).
    Also verified live that `serena_antigravity_hook.py` does not trigger
    reminders after reading external `security-audit` skill docs outside
    `project_dir`.
- **Isolated E2E & unit tests (temp `PLUGIN_DATA` and `CONTEXT_MODE_DATA_DIR`)**:
  Verified both stubbed unit tests (22 active tests on Windows, plus 1 POSIX-only
  `SIGTERM` test in `local/validation/tests/`) and isolated E2E runs against the
  unmodified upstream 2.2.20 `hook.mjs` + `server.mjs` bundle: `--agent qwen`
  launcher alignment, multi-workspace switching on one server process,
  `os.tmpdir()` fallback when `PLUGIN_DATA` is unset, quoted Scoop PATH Git Bash
  fix, `ctx_upgrade` request + notification + JSON-RPC batch blocking (including
  empty `[]` batch forwarding, standard JSON-RPC `-32600` errors for
  non-`tools/call` and malformed/bad-`id` siblings in mixed batches, non-object
  array `params` preservation, and child non-zero exit propagation),
  line-buffered chunked stdout non-interleaving,
  `PreToolUse` empty-stdout pass-through, relative-path skill (`.agent/` and
  `.agents/`), `~/.gemini/antigravity/mcp/` (including whitespace-padded and
  Windows `\\?\` extended-length paths, with `~/.gemini/antigravity/brain/` kept
  non-exempt), and audio/video exemptions, `call_mcp_tool(..., Arguments=...)`
  call-hint rewrites without `)(` syntax (hyphen and underscore prefixes,
  contractions inside `(...)`, raw Windows trailing backslashes, and unbalanced
  `(`), `with offset and limit` ->
  `with StartLine and EndLine` hint rewrite for external >16 KB packets,
  `PostToolUse` untruncated, truncated, negative Windows (`-1` -> `4294967295`),
  and explicit-error non-zero exit translation (surfaced in `ctx_resume`, stdout
  anti-spoofing on exit `0`), `PreInvocation` reactive-wakeup prompt
  deduplication (3 identical wakeups collapsed to 1 prompt, hashed state only),
  direct `.*context-mode.*` / `.*context_mode.*` MCP workspace refresh,
  malformed JSON fail-open, and Serena hook coexistence (ignoring external paths
  outside `project_dir`).
- **Security-audit Windows script checks**: `advise.cjs` completed on this
  repository in under 1 second, `diff-review/build-packet.cjs --head WORKTREE`
  completed in ~0.5 seconds (producing an ~89 KB review packet), and
  `diff-review/gate.cjs` validated a synthetic review reply cleanly (writing
  Markdown, SARIF, and JSON outputs);
  `advise.test.cjs`, `framework-defaults.test.cjs`, `org-context.test.cjs`,
  `validate-coverage-ledger.test.cjs`, `validate-findings.test.cjs`,
  `deps/scan-deps.test.cjs`, `diff-review/gate.test.cjs`,
  `diff-review/host-contract.test.cjs`, `unit-review/merge-units.test.cjs`, and
  `unit-review/plan-units.test.cjs` passed (10 of 16 suites). Windows limits
  observed across the remaining 6 suites: `diff-review/build-packet.test.cjs`
  passed 49/54 tests in 91 seconds with 5 Windows NTFS/Git-specific failures
  (3 tests creating filenames containing `"` or `\n`, 1 POSIX file-mode test,
  1 `--head WORKTREE` symlink test); `delegate/omp-source.test.py` fails with
  missing `os.O_DIRECTORY`; `delegate/run-agents.test.cjs` fails with exit 5 /
  POSIX test shims; `unit-review/cross-unit.test.cjs` and
  `unit-review/final-report.test.cjs` fail on forward-slash `deps/src` regexes
  vs Windows `deps\src`; and `attack-classes.test.cjs` expects the skill
  directory itself to be inside a Git checkout.

Fresh installations from scratch, POSIX `SIGTERM` launcher verification on
Linux/macOS, and live Agent-driven `security-audit` reviews remain unverified.
