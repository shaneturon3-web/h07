# h07 Codex bridge

`codex/bin/h07-bridge.mjs` is the first operational wrapper around the Codex
app-server. It keeps Codex as the single backend while mirroring the lifecycle
of Codex threads and turns into h07's canonical `.sessions` store.

It does not copy Codex databases, plugins, UI, credentials, or historical
session trees. The small bridge map under `.sessions/bridges/` only records the
relationship between a live Codex thread id and its h07 session id.

The bridge is intentionally conservative: it records requested thread/turn
events and user input; response/event projection and full provider handoff are
the next contract checks.
