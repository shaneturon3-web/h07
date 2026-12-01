#!/usr/bin/env node
const base = process.env.H07_BASE_URL || "http://127.0.0.1:8765";
async function get(path, options) { const response = await fetch(`${base}${path}`, options); if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`); return response; }
const health = await (await get("/health")).json();
if (health.status !== "ok" || health.contract !== "h07.health.v1") throw new Error("kernel health contract failed");
const selected = await (await get("/themes/opencode-harness/select", { method: "POST" })).json();
if (selected.id !== "opencode-harness" || selected.selected !== true) throw new Error("OpenCode theme selection failed");
const theme = await (await get("/themes/opencode-harness")).json();
if (theme.id !== "opencode-harness") throw new Error("theme runtime contract failed");
const page = await (await get("/")).text();
if (!page.includes('<div id="root"></div>') || !/assets\/index-[^\"]+\.js/.test(page)) throw new Error("h07 UI shell failed");
console.log(JSON.stringify({ status: "ok", surface: "opencode-harness", kernel: health.status, theme: theme.id, ui: "shell-loaded" }));
