# h07 pre-UI runtime

This tree is the portable pre-UI runtime of h07. It has one backend, one active
execution owner (`codex-integrated`), and h07-owned capabilities. CCE and the
Codex memory store are inspected as shared resources; neither becomes a second
runtime or a second Composer selector.

The installation intentionally contains no UI/Desktop and no historical donor
runtime. Themes will be added later as presentation-only layers over this same
backend.

## Commands

```bash
npm run capabilities
npm run memory
npm run routes
npm run health
npm run headless -- "Return a result" --owner codex --execute
```

`capabilities` is filesystem discovery. `headless` performs actual Codex
execution through the h07 runtime. No credentials are read or emitted by these
commands.
