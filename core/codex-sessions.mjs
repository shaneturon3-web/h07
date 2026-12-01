import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";

export const CODEX_SESSIONS_CONTRACT = "umh.codex-sessions.v1";

function readJsonl(file) {
  try { return fs.readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean).flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } }); } catch { return []; }
}

function codexFiles(home = os.homedir()) {
  return { index: path.join(home, ".codex", "session_index.jsonl"), history: path.join(home, ".codex", "history.jsonl") };
}

export function searchCodexSessions(query = "", { home = os.homedir(), limit = 50 } = {}) {
  const files = codexFiles(home);
  const index = readJsonl(files.index);
  const history = readJsonl(files.history);
  const q = String(query).trim().toLowerCase();
  const byId = new Map(index.map((item) => [item.id, { id: item.id, title: item.thread_name || item.id, updatedAt: item.updated_at, source: "codex-index", messages: [] }]));
  for (const item of history) {
    const row = byId.get(item.session_id) || { id: item.session_id, title: item.session_id, updatedAt: null, source: "codex-history", messages: [] };
    row.messages.push({ ts: item.ts, text: item.text });
    if (!byId.has(item.session_id)) byId.set(item.session_id, row);
  }
  const sessions = [...byId.values()].filter((item) => !q || item.id.toLowerCase().includes(q) || item.title.toLowerCase().includes(q) || item.messages.some((m) => m.text.toLowerCase().includes(q))).map((item) => ({ ...item, messageCount: item.messages.length, preview: item.messages.find((m) => !q || m.text.toLowerCase().includes(q))?.text?.slice(0, 240) || "" })).slice(0, limit);
  return { contract: CODEX_SESSIONS_CONTRACT, status: "read-only", source: files, sessions };
}

export function importCodexSession(root, sessionId, { home = os.homedir() } = {}) {
  const found = searchCodexSessions(sessionId, { home, limit: 10 }).sessions.find((item) => item.id === sessionId);
  if (!found) throw new Error("Codex session not found");
  const id = `codex-${sessionId}`;
  const dir = path.join(root, ".umh-sessions", "imports"); fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, `${id}.json`);
  const imported = { contract: CODEX_SESSIONS_CONTRACT, id, source: { host: "codex", sessionId, files: codexFiles(home) }, importedAt: new Date().toISOString(), title: found.title, messages: found.messages.map((message) => ({ id: crypto.randomUUID(), role: "user", content: message.text, createdAt: message.ts })) };
  fs.writeFileSync(target, `${JSON.stringify(imported, null, 2)}\n`, { mode: 0o600 });
  return { contract: CODEX_SESSIONS_CONTRACT, status: "imported-copy", id, sourceSessionId: sessionId, file: target, messageCount: imported.messages.length };
}

export function readImportedSession(root, id) {
  const target = path.join(root, ".umh-sessions", "imports", `${id}.json`);
  if (!fs.existsSync(target)) throw new Error("Imported session not found");
  return JSON.parse(fs.readFileSync(target, "utf8"));
}

export function modifyImportedSession(root, id, patch = {}) {
  const current = readImportedSession(root, id);
  const next = { ...current, title: patch.title === undefined ? current.title : String(patch.title), messages: patch.messages === undefined ? current.messages : patch.messages, modifiedAt: new Date().toISOString(), modified: true };
  const target = path.join(root, ".umh-sessions", "imports", `${id}.json`);
  fs.writeFileSync(target, `${JSON.stringify(next, null, 2)}\n`, { mode: 0o600 });
  return { contract: CODEX_SESSIONS_CONTRACT, status: "modified-copy", id, sourceSessionId: current.source.sessionId, file: target, messageCount: next.messages.length };
}
