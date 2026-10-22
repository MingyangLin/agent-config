# Compatibility

| Component | Current Codex/Windows baseline | Other clients / systems |
| --- | --- | --- |
| Commit-message instructions | Imported; static checks only; Agent behavior pending | Potentially reusable; no client validation |
| Serena MCP | Local package 1.7.0 and config inspected; fresh install pending | Requires each client's MCP configuration |
| UTF-8 wrapper | Stub-based tests; live reminder/lifecycle tests pending | Python wrapper may be reusable; wiring unverified |
| Hook preparation helper | Windows command generation only | CLI rejects non-Windows hosts |
| Codex preference fragments | TOML syntax checked; target-client loading pending | Codex-specific |
| Client-managed plugins/node_repl/notify | Metadata only | Re-establish through the relevant client |

Do not equate a matching hook name across clients with compatible payloads,
tool matchers, blocking decisions, or exit-code interpretation. Translate and
test each adapter independently.

Observed tools: Codex CLI 0.163.0, uv 0.13.5, Serena 1.7.0, on 2026-10-22.
These are observations rather than a complete environment lock or a claim that
newer versions are supported.
