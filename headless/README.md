# Harness headless

`headless/run.mjs` executes Core without the UI or Desktop.

```bash
node headless/run.mjs "summarize the workspace" --owner codex --execute
```

It uses the same `umh.runtime.v1` contract as the UI. Donor applications are
optional adapters; when no adapter matches the requested owner the run is
reported as `blocked` instead of failing.
