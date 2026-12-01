# REA package contract

Owner: `semantic-router`
Depends-on: `semantic-router`, `tools`
Required-by: `semantic-router`

## Function

REA supplies bounded reverse-engineering and analysis work when a task requires
it. It is an h07 package, not a parallel backend or a continuously running MCP
service.

## Runtime

The only approved runtime is `rea-agents` `6.9.0`, installed from this
directory's committed lockfile with `npm ci --omit=dev --ignore-scripts`.
`node_modules` is generated operational state and is never source to copy from
Latitude or commit to h07.

## Boundaries

- No Ghidra integration is implied or started by this package.
- It receives an explicit, authorized target per task.
- Its result must retain the command, target and produced evidence.
- It does not own h07 memory or provider selection.

## Acceptance

The package is available only after a clean external installation performs a
real, read-only analysis of an authorized disposable target and writes
verifiable output without Latitude or OpenCode dependencies.
