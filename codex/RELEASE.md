# Integrated Codex release

- Version: `codex-cli 0.154.0`
- Architecture: `x86_64-unknown-linux-musl`
- Source release: local standalone Codex release selected during h07 discovery
- File: `codex/bin/codex`
- SHA-256: `3188814c35471432d4123203e0eb38e5bddc60226e3d7ddf0e59e649ea140022`

The binary is a reference-integrated copy. h07 executes this path through its
runtime wrapper; it does not invoke a PATH-installed Codex binary. Updates are
new copies compared by version and hash, then deliberately promoted.

## Update decision — 2026-11-30

- Verified baseline: `codex-cli 0.154.0` (this file and the bundled binary).
- Newer reference observed on Latitude: `codex-cli 0.163.0-alpha.11`, embedded
  in Latitude's plugin host rather than installed on PATH.
- Decision: do not adopt the Latitude alpha. Its public CLI addition is
  `--no-daemon`; the rest of its observed delta is host feature-flag state.
- Upgrade rule: evaluate only a new stable copy, preserve it as a separate
  candidate, verify version and SHA-256 with `npm run codex-release`, then run
  the real external headless check before promotion.

## Credential boundary

The integrated binary runs with `CODEX_HOME=state/codex-home`. Its account
credential is h07 runtime state, not a plugin, memory, session, or MCP import.
It is intentionally excluded from source promotion and must be supplied to
each trusted installation through an explicit credential transfer or login.
