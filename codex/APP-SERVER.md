# h07 Codex app-server seam

This launcher is the pending integration seam for the principal h07 interface.
It runs the integrated Codex copy with h07's `state/codex-home` and forwards
the app-server stdio protocol without creating a second backend.

The h07 wrapper will later bind session, memory, receipts and provider
continuity to the app-server messages. Until that contract is verified, this
file is an execution seam, not a promoted UI.

Run from the h07 root:

```sh
node codex/bin/h07-app-server.mjs
```
