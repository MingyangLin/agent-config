# Verification scope

The public collection records validation conclusions. Validation scripts and
fixtures are kept locally; changes require revalidation of the affected scope.

| Component / check | Result and limits |
| --- | --- |
| Response style | The file matches the local Codex instructions after newline normalization. The same four rules were saved in ChatGPT and Codex Cloud. Response behavior across agents was not tested. |
| Catalog and examples | Component fields, paths, TOML syntax, import fingerprints, and local documentation links passed checks |
| Configuration sync | The optional model, reasoning, service tier, feature and memory settings match the selected local values. Both included skills and the Serena wrapper match their installed files after newline normalization. |
| Preparation helper | Output isolation, existing-file protection, final-path generation and quoting passed local tests |
| UTF-8 hook wrapper | Unicode handling, policy exit codes, and exception logging passed tests with a stub Serena module |
| Public-data review | The local scanner checks files, staged blobs and reachable history for credential patterns. Publication checks also cover author and committer emails in the outgoing history. |
| Commit privacy checks | This checkout uses local Git hooks to check staged files, the commit message and Git identities. New clones require their own hook setup. |
| Commit-message format | Skill format validation passed; Agent behavior remains pending |
| Project-hygiene | See component manifest for format and preparation checks; independent Agent behavior and automatic selection remain unverified |
| Source attribution | Selected upstream instruction files matched; scope and unknowns are recorded per component |
| Live integration | Fresh Codex configuration loading, real hook delivery, and complete environment setup remain pending |

These results apply to the reviewed component contents. An installed version
does not prove successful integration. TOML parsing does not validate Codex's
configuration loader; stub tests do not establish live Serena or Codex behavior.
Secret-pattern checks are not a guarantee that every kind of sensitive data is
detected. Git history must be reviewed separately before publication, including
older file contents and commit author/time metadata.
