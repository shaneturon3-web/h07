# h07 Codex surface

The usable h07 interface is the integrated Codex UI launched by
`codex/bin/h07-codex`. The launcher selects the external h07 tree and its
private `state/codex-home`; it does not install another Codex or copy the
historical web UI.

The app-server bridge remains the continuity layer for h07 `.sessions`, while
this launcher is the human-facing Codex surface. Both point to the same h07
installation and no historical UI tree is required.
