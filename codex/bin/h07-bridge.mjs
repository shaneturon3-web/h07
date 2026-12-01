#!/usr/bin/env node
import readline from "node:readline";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createSession, appendMessage, appendTimelineEvent } from "../../core/session.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const codex = process.env.H07_CODEX_BIN || path.join(root, "codex", "bin", "codex");
const home = process.env.H07_CODEX_HOME || path.join(root, "state", "codex-home");
const mapDir = path.join(root, ".sessions", "bridges");
fs.mkdirSync(mapDir, { recursive: true });

const child = spawn(codex, ["app-server", "--stdio"], {
  cwd: root,
  env: { ...process.env, CODEX_HOME: home },
  stdio: ["pipe", "pipe", "inherit"],
});
const map = new Map();
// h07 fix 2026-12-01: recargar el mapa hilo->sesion persistido en
// .sessions/bridges/*.json al arrancar. Sin esto, tras reiniciar el API
// un turno a una sesion vieja crea sesion nueva (el mapa era solo memoria).
try {
  for (const file of fs.readdirSync(mapDir)) {
    if (!file.endsWith(".json")) continue;
    try {
      const data = JSON.parse(fs.readFileSync(path.join(mapDir, file), "utf8"));
      if (data?.contract === "h07.codex-bridge.v1" && data.codexThreadId && data.sessionId) {
        map.set(String(data.codexThreadId), String(data.sessionId));
      }
    } catch {}
  }
} catch {}
const pendingStarts = new Map();
const responses = new Map();
const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
const out = readline.createInterface({ input: child.stdout, crlfDelay: Infinity });

function textFromInput(input) {
  if (typeof input === "string") return input;
  if (!Array.isArray(input)) return "";
  return input.map((item) => typeof item === "string" ? item : item.text || item.content || "").filter(Boolean).join("\n");
}

function persistBridge(codexId, sessionId) {
  fs.writeFileSync(path.join(mapDir, `${codexId}.json`), JSON.stringify({ contract: "h07.codex-bridge.v1", codexThreadId: codexId, sessionId, createdAt: new Date().toISOString() }, null, 2) + "\n", { mode: 0o600 });
}

function handleRequest(message) {
  const method = message?.method;
  const params = message?.params || {};
  if (method === "thread/start") {
    const session = createSession(root, { title: `Codex ${params.model || "thread"}`, project: params.cwd || root });
    const requestedId = message.id == null ? `pending-${session.id}` : String(message.id);
    map.set(requestedId, session.id);
    pendingStarts.set(requestedId, session.id);
    persistBridge(requestedId, session.id);
    appendTimelineEvent(root, session.id, { type: "codex.thread.start", status: "requested", owner: "codex-integrated", detail: { cwd: params.cwd || root, model: params.model || null } });
  }
  if (method === "turn/start") {
    const codexId = params.threadId == null ? null : String(params.threadId);
    const sessionId = codexId && map.get(codexId);
    const input = textFromInput(params.input);
    if (sessionId && input) appendMessage(root, sessionId, { role: "user", content: input, owner: "codex-integrated", classification: "normal" });
    if (sessionId) appendTimelineEvent(root, sessionId, { type: "codex.turn.start", status: "requested", owner: "codex-integrated", detail: { turnId: message.id ?? null } });
  }
}

rl.on("line", (line) => {
  if (!line.trim()) return;
  try { handleRequest(JSON.parse(line)); } catch (error) { console.error(`h07 bridge: ${error.message}`); }
  child.stdin.write(`${line}\n`);
});
out.on("line", (line) => {
  try {
    const message = JSON.parse(line);
    if (message.method === "item/agentMessage/delta") {
      const params = message.params || {};
      const current = responses.get(String(params.threadId)) || "";
      responses.set(String(params.threadId), current + (params.delta || ""));
    }
    if (message.method === "turn/completed") {
      const threadId = String(message.params?.threadId || "");
      const sessionId = map.get(threadId);
      const response = responses.get(threadId) || "";
      if (sessionId && response) {
        appendMessage(root, sessionId, { role: "assistant", content: response, owner: "codex-integrated", classification: "normal" });
        appendTimelineEvent(root, sessionId, { type: "codex.turn.completed", status: "completed", owner: "codex-integrated", detail: { turnId: message.params?.turnId || null } });
        responses.delete(threadId);
      }
    }
    const requestId = message.id == null ? null : String(message.id);
    const threadId = message.result?.thread?.id;
    if (requestId && threadId && pendingStarts.has(requestId)) {
      const sessionId = pendingStarts.get(requestId);
      map.set(String(threadId), sessionId);
      persistBridge(String(threadId), sessionId);
      pendingStarts.delete(requestId);
    }
  } catch {}
  process.stdout.write(`${line}\n`);
});
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
child.on("error", (error) => { console.error(error.message); process.exit(1); });
