#!/usr/bin/env node
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { listSessions, readSession, createSession, appendMessage, appendTimelineEvent } from "../core/session.mjs";
import { discoverThemes, themeView, validateTheme, writeTheme, removeTheme, readSelectedTheme, writeSelectedTheme } from "../core/themes.mjs";
import { discoverSurfaces, surfaceView, selectSurface } from "../core/surfaces.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = process.env.H07_UI_DIST || (process.env.H07_SURFACE === "opencode" ? path.join(root, "ui", "opencode-surface") : path.join(root, "ui", "muse-h07-v0.2.0"));
const port = Number(process.env.H07_API_PORT || 8765);
const bridgePath = path.join(root, "codex", "bin", "h07-bridge.mjs");
const bridge = spawn(process.execPath, [bridgePath], { cwd: root, env: process.env, stdio: ["pipe", "pipe", "inherit"] });
const bridgeOut = readline.createInterface({ input: bridge.stdout, crlfDelay: Infinity });
const pending = new Map();
const sessionThreads = new Map();
const threadSessions = new Map();
const subscribers = new Map();
const surfaceRecordsFile = path.join(root, ".surface-records.json");
function readSurfaceRecords() { try { return JSON.parse(fs.readFileSync(surfaceRecordsFile, "utf8")); } catch { return {}; } }
function writeSurfaceRecords(value) { fs.writeFileSync(surfaceRecordsFile, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 }); }
function surfaceRecordId() { return `rec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`; }
let rpcId = 1;
let initialized = false;

function sendBridge(method, params = {}) {
  const id = rpcId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pending.delete(String(id)); reject(new Error(`Codex bridge timeout: ${method}`)); }, 30000);
    pending.set(String(id), { resolve: (value) => { clearTimeout(timer); resolve(value); }, reject });
    bridge.stdin.write(`${JSON.stringify({ id, method, params })}\n`);
  });
}
function broadcast(sessionId, event) {
  for (const res of subscribers.get(sessionId) || []) res.write(`data: ${JSON.stringify(event)}\n\n`);
}
function h07Event(sessionId, type, extra = {}) {
  return { id: `h07-${Date.now()}-${Math.random().toString(16).slice(2)}`, type, sessionId, at: new Date().toISOString(), ...extra };
}
bridgeOut.on("line", (line) => {
  if (!line.trim()) return;
  let message; try { message = JSON.parse(line); } catch { return; }
  const request = message.id == null ? null : pending.get(String(message.id));
  if (request) { pending.delete(String(message.id)); request.resolve(message); }
  const params = message.params || {};
  const threadId = params.threadId == null ? null : String(params.threadId);
  const sessionId = threadId && threadSessions.get(threadId);
  const newThread = message.result?.thread?.id == null ? null : String(message.result.thread.id);
  if (newThread && pending.get(String(message.id)) == null) {
    const mapped = [...pending.values()].find((item) => item.threadRequestId === String(message.id));
    if (mapped) { threadSessions.set(newThread, mapped.sessionId); sessionThreads.set(mapped.sessionId, newThread); }
  }
  if (!sessionId) return;
  if (message.method === "turn/started") broadcast(sessionId, h07Event(sessionId, "turn_started"));
  if (message.method === "item/agentMessage/delta") broadcast(sessionId, h07Event(sessionId, "message_delta", { messageId: `assistant-${params.turnId || "current"}`, text: params.delta || "" }));
  if (message.method === "turn/completed") broadcast(sessionId, h07Event(sessionId, "turn_completed"));
  if (message.method === "error") broadcast(sessionId, h07Event(sessionId, "error", { error: { message: params.message || "Codex error" } }));
});
bridge.on("exit", (code) => { for (const item of pending.values()) item.reject(new Error(`Codex bridge exited (${code})`)); pending.clear(); });

async function ensureThread(sessionId, model) {
  if (!initialized) {
    const init = await sendBridge("initialize", { clientInfo: { name: "h07-ui", title: "h07 UI", version: "0.2.0" }, capabilities: {} });
    if (init.error) throw new Error(init.error.message || "Codex initialization failed");
    initialized = true;
  }
  if (sessionThreads.has(sessionId)) return sessionThreads.get(sessionId);
  // h07 fix 2026-12-01: reutilizar el hilo Codex persistido para esta sesion
  // (.sessions/bridges/<uuid>.json) en vez de abrir thread/start, que el
  // bridge persistiria como sesion nueva. Solo valen archivos cuyo
  // codexThreadId es UUID (los 1.json, 2.json... guardan ids de RPC, no hilos).
  // El resume va FUERA del try: si Codex no puede resumir el hilo, el turno
  // debe fallar con error, no crear sesion nueva en silencio.
  let best = null;
  try {
    const bridgesDir = path.join(root, ".sessions", "bridges");
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    for (const file of fs.readdirSync(bridgesDir)) {
      if (!file.endsWith(".json")) continue;
      try {
        const data = JSON.parse(fs.readFileSync(path.join(bridgesDir, file), "utf8"));
        if (data?.contract === "h07.codex-bridge.v1" && data.sessionId === sessionId && uuid.test(String(data.codexThreadId || ""))) {
          if (!best || String(data.createdAt || "") > String(best.createdAt || "")) best = data;
        }
      } catch {}
    }
  } catch {}
  if (best) {
    const id = String(best.codexThreadId);
    // h07 fix 2026-12-01 (2a parte): el app-server nuevo no conoce el hilo
    // viejo hasta thread/resume; sin esto turn/start falla en silencio y la
    // respuesta nunca se persiste. Verificado en scratch 2026-12-01 09:12.
    const resumed = await sendBridge("thread/resume", { threadId: id });
    if (resumed.error) throw new Error(resumed.error.message || "Codex could not resume thread");
    threadSessions.set(id, sessionId); sessionThreads.set(sessionId, id);
    appendTimelineEvent(root, sessionId, { type: "codex.thread.reused", status: "completed", owner: "h07-api", detail: { threadId: id } });
    return id;
  }
  const response = await sendBridge("thread/start", { cwd: root, model: resolveModel(model) });
  const threadId = response.result?.thread?.id;
  if (!threadId) throw new Error(response.error?.message || "Codex did not create a thread");
  const id = String(threadId);
  threadSessions.set(id, sessionId); sessionThreads.set(sessionId, id);
  appendTimelineEvent(root, sessionId, { type: "codex.thread.linked", status: "completed", owner: "h07-api", detail: { threadId: id } });
  return id;
}
async function createCodexSession(body) {
  if (!initialized) {
    const init = await sendBridge("initialize", { clientInfo: { name: "h07-ui", title: "h07 UI", version: "0.2.0" }, capabilities: {} });
    if (init.error) throw new Error(init.error.message || "Codex initialization failed");
    initialized = true;
  }
  const response = await sendBridge("thread/start", { cwd: body.project || root, model: resolveModel(body.modelId) });
  const threadId = response.result?.thread?.id;
  if (!threadId) throw new Error(response.error?.message || "Codex did not create a thread");
  const bridgeMap = path.join(root, ".sessions", "bridges", `${threadId}.json`);
  const mapped = JSON.parse(fs.readFileSync(bridgeMap, "utf8"));
  sessionThreads.set(mapped.sessionId, String(threadId)); threadSessions.set(String(threadId), mapped.sessionId);
  return readSession(root, mapped.sessionId);
}

function listCodexModels() {
  const fallback = [{ id: "gpt-5.6-luna", name: "GPT-5.6-Luna", providerId: "codex-integrated" }];
  try {
    const cache = JSON.parse(fs.readFileSync(path.join(root, "state", "codex-home", "models_cache.json"), "utf8"));
    const listed = (cache.models || []).filter((m) => m.visibility === "list" && m.slug !== "gpt-6-astra");
    if (!listed.length) return fallback;
    return listed.map((m) => ({ id: m.slug, name: m.display_name || m.slug, providerId: "codex-integrated" }))
      .sort((a, b) => (a.id === "gpt-5.6-luna" ? -1 : b.id === "gpt-5.6-luna" ? 1 : 0));
  } catch { return fallback; }
}
function resolveModel(requested) {
  const models = listCodexModels();
  if (requested && models.some((m) => m.id === requested)) return requested;
  return "gpt-5.6-luna";
}
function json(res, value, status = 200) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
  res.end(JSON.stringify(value));
}
function readBody(req) {
  return new Promise((resolve) => { let data = ""; req.on("data", (chunk) => { data += chunk; }); req.on("end", () => { try { resolve(JSON.parse(data || "{}")); } catch { resolve({}); } }); });
}
function error(res, status, message, code = "h07_error") { json(res, { error: { code, message } }, status); }
function page(items) { return { items, total: items.length, page: 1, pageSize: items.length }; }
function themePayload() {
  const view = themeView(root);
  const items = view.themes.map((theme) => ({ ...theme, selected: theme.id === view.active }));
  return { ...view, themes: items, items, total: items.length };
}
function staticFile(res, pathname) {
  const relative = pathname === "/" ? "index.html" : pathname.replace(/^\//, "");
  let file = path.resolve(dist, relative);
  const base = path.resolve(dist);
  // React Router routes such as /start are client routes, not disk paths.
  // Keep asset/path traversal protection, then fall back to the SPA shell.
  if (!file.startsWith(base + path.sep)) return false;
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    if (path.extname(relative)) return false;
    file = path.join(base, "index.html");
  }
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };
  res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res); return true;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (req.method === "OPTIONS") { res.writeHead(204, { "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,DELETE,OPTIONS", "access-control-allow-headers": "content-type" }); res.end(); return; }
  try {
    if (req.method === "GET" && url.pathname === "/health") { json(res, { contract: "h07.health.v1", status: "ok", version: "h07", root, sessions: listSessions(root).length }); return; }
    if (req.method === "GET" && url.pathname === "/api/umh/runtime") {
      json(res, { contract: "h07.surface-runtime.v1", market: { health: { available: 1, total: 1 }, memory: { providers: ["h07"] }, capabilities: [] }, models: { status: "available", models: listCodexModels().map((model) => ({ id: model.id, provider: model.providerId, name: model.name, availability: "available" })) }, agents: { agents: [{ id: "codex-integrated", name: "Codex integrated" }] }, tools: { tools: [] }, plugins: { plugins: [] } }); return;
    }
    if (req.method === "GET" && url.pathname === "/api/umh/market") { json(res, { contract: "h07.surface-market.v1", status: "available", owner: "h07", kernel: "h07" }); return; }
    if (req.method === "POST" && url.pathname === "/api/umh/run") {
      const body = await readBody(req); const text = String(body.task || "").trim();
      if (!text) return error(res, 400, "task required", "invalid_task");
      const session = createSession(root, { title: text.slice(0, 60), project: root });
      const threadId = await ensureThread(session.id, body.model); await sendBridge("turn/start", { threadId, input: [{ type: "text", text }] });
      json(res, { status: "dispatched", provider: "codex-integrated", model: resolveModel(body.model), sessionId: session.id, text: "h07 recibió la tarea y la envió al kernel Codex integrado." }); return;
    }
    if (req.method === "POST" && url.pathname === "/actions") {
      const body = await readBody(req); const store = readSurfaceRecords(); const action = body.action; const args = body.args || {};
      if (action === "records.list") return json(res, { data: { records: store[args.collection] || [] } });
      if (action === "records.create") { const row = { id: args.id || surfaceRecordId(), value: args.value, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }; (store[args.collection] ||= []).push(row); writeSurfaceRecords(store); return json(res, { data: row }); }
      if (action === "records.replace") { const row = (store[args.collection] || []).find((item) => item.id === args.id); if (!row) return error(res, 404, "record not found"); row.value = args.value; row.updated_at = new Date().toISOString(); writeSurfaceRecords(store); return json(res, { data: row }); }
      if (action === "records.delete") { store[args.collection] = (store[args.collection] || []).filter((item) => item.id !== args.id); writeSurfaceRecords(store); return json(res, { data: { id: args.id } }); }
      return error(res, 400, `unsupported action: ${action}`, "unsupported_action");
    }
    if (req.method === "GET" && url.pathname === "/sessions") { json(res, page(listSessions(root))); return; }
    if (req.method === "POST" && url.pathname === "/sessions") { const body = await readBody(req); const session = await createCodexSession(body); json(res, session); return; }
    let match = url.pathname.match(/^\/sessions\/([^/]+)$/);
    if (match && req.method === "GET") { json(res, readSession(root, decodeURIComponent(match[1]))); return; }
    match = url.pathname.match(/^\/sessions\/([^/]+)\/messages$/);
    if (match && req.method === "GET") { const session = readSession(root, decodeURIComponent(match[1])); json(res, page(session.messages || [])); return; }
    if (match && req.method === "POST") {
      const sessionId = decodeURIComponent(match[1]); const body = await readBody(req); const text = String(body.content || body.text || "").trim();
      if (!text) return error(res, 400, "message text is required", "invalid_message");
      const threadId = await ensureThread(sessionId, body.modelId);
      broadcast(sessionId, h07Event(sessionId, "turn_started"));
      await sendBridge("turn/start", { threadId, input: [{ type: "text", text }] });
      const session = readSession(root, sessionId);
      json(res, session.messages.at(-1)); return;
    }
    match = url.pathname.match(/^\/sessions\/([^/]+)\/events$/);
    if (match && req.method === "GET") { const sessionId = decodeURIComponent(match[1]); res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive", "access-control-allow-origin": "*" }); res.write(`data: ${JSON.stringify({ id: `connected-${Date.now()}`, type: "reconnected", sessionId })}\n\n`); const set = subscribers.get(sessionId) || new Set(); set.add(res); subscribers.set(sessionId, set); const timer = setInterval(() => res.write(": keepalive\n\n"), 15000); req.on("close", () => { clearInterval(timer); set.delete(res); if (!set.size) subscribers.delete(sessionId); }); return; }
    if (req.method === "GET" && url.pathname === "/themes") { json(res, themePayload()); return; }
    if (req.method === "GET" && url.pathname === "/surfaces") { const view = surfaceView(root); json(res, { ...view, items: view.surfaces.map((surface) => ({ ...surface, selected: surface.id === view.active })), total: view.surfaces.length }); return; }
    match = url.pathname.match(/^\/surfaces\/([^/]+)$/);
    if (match && req.method === "GET") { const view = surfaceView(root, decodeURIComponent(match[1])); if (!view.selected) return error(res, 404, "surface not found", "surface_not_found"); json(res, view.selected); return; }
    match = url.pathname.match(/^\/surfaces\/([^/]+)\/select$/);
    if (match && req.method === "POST") { try { json(res, selectSurface(root, decodeURIComponent(match[1]))); } catch (err) { error(res, 404, err.message, "surface_not_found"); } return; }
    match = url.pathname.match(/^\/themes\/([^/]+)$/);
    if (match && req.method === "GET") { const view = themeView(root, decodeURIComponent(match[1])); if (!view.selected) return error(res, 404, "theme not found", "theme_not_found"); json(res, view.selected); return; }
    if (req.method === "POST" && url.pathname === "/themes/import") { const body = await readBody(req); const validation = validateTheme(body); if (!validation.valid) return error(res, 400, validation.errors.join("; "), "invalid_theme"); writeTheme(root, body); json(res, body, 201); return; }
    match = url.pathname.match(/^\/themes\/([^/]+)\/select$/);
    if (match && req.method === "POST") { const id = decodeURIComponent(match[1]); const view = themeView(root, id); if (!view.selected) return error(res, 404, "theme not found", "theme_not_found"); writeSelectedTheme(root, id); json(res, { ...view.selected, selected: true }); return; }
    if (match && req.method === "DELETE") { json(res, removeTheme(root, decodeURIComponent(match[1]))); return; }
    if (req.method === "GET" && url.pathname === "/providers") { const providers = [{ id: "codex-integrated", name: "Codex integrado", state: "available", models: listCodexModels() }]; json(res, page(providers)); return; }
    if (req.method === "GET" && url.pathname === "/providers/models") { json(res, page(listCodexModels())); return; }
    if (req.method === "GET" && url.pathname === "/memory") { json(res, page([])); return; }
    if (req.method === "GET" && url.pathname === "/capabilities") { json(res, { contract: "h07.capabilities.v1", items: [] }); return; }
    if (req.method === "GET" && url.pathname === "/receipts") { json(res, page([])); return; }
    if (req.method === "GET" && url.pathname === "/search") { json(res, page([])); return; }
    if (req.method === "GET" && staticFile(res, url.pathname)) return;
    error(res, 404, `route not found: ${req.method} ${url.pathname}`, "not_found");
  } catch (err) { error(res, 400, err instanceof Error ? err.message : String(err), "request_failed"); }
});
server.listen(port, "127.0.0.1", () => console.log(`h07 API/UI: http://127.0.0.1:${port}/`));
