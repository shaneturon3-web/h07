#!/usr/bin/env node
// smoke-deepseek-surface.mjs — espejo del smoke de Codex-L (theme/opencode),
// adaptado a deepseek-harness + verificación de la config consultable (Cara 2).
// Uso: H07_BASE_URL=http://127.0.0.1:18766 node scripts/smoke-deepseek-surface.mjs
const base = process.env.H07_BASE_URL || "http://127.0.0.1:8765";
async function get(path, options) { const response = await fetch(`${base}${path}`, options); if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`); return response; }
const health = await (await get("/health")).json();
if (health.status !== "ok" || health.contract !== "h07.health.v1") throw new Error("kernel health contract failed");
const selectedSurface = await (await get("/surfaces/deepseek-harness/select", { method: "POST" })).json();
if (selectedSurface.id !== "deepseek-harness" || selectedSurface.kernel !== "h07" || selectedSurface.selected !== true) throw new Error("DeepSeek surface selection failed");
const selected = await (await get("/themes/deepseek-harness/select", { method: "POST" })).json();
if (selected.id !== "deepseek-harness" || selected.selected !== true) throw new Error("DeepSeek theme selection failed");
const theme = await (await get("/themes/deepseek-harness")).json();
if (theme.id !== "deepseek-harness") throw new Error("theme runtime contract failed");
if (!theme.tokens || theme.tokens.accent !== "#7dd3fc" || theme.tokens.bg !== "#07131c") throw new Error("theme tokens contract failed");
const page = await (await get("/")).text();
if (!page.includes('<div id="root"></div>') || !/assets\/index-[^"]+\.js/.test(page)) throw new Error("h07 UI shell failed");
console.log(JSON.stringify({ status: "ok", surface: "deepseek-harness", kernel: health.status, theme: theme.id, ui: "shell-loaded" }));
