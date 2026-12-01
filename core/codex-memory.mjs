import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { searchCodexSessions } from "./codex-sessions.mjs";
import { writeMemory } from "./memory.mjs";

const SESSION_ROOT = path.join(os.homedir(), ".codex", "sessions");

function newestFiles(limit) {
  if (!fs.existsSync(SESSION_ROOT)) return [];
  return fs.readdirSync(SESSION_ROOT, { recursive: true }).map(name => path.join(SESSION_ROOT, name)).filter(file => file.endsWith(".jsonl") && fs.statSync(file).isFile()).map(file => ({ file, mtimeMs: fs.statSync(file).mtimeMs })).sort((a, b) => b.mtimeMs - a.mtimeMs).slice(0, limit);
}

function filesSinceDays(days) {
  if (!fs.existsSync(SESSION_ROOT)) return [];
  const cutoff = Date.now() - Math.max(0, Number(days) || 0) * 24 * 60 * 60 * 1000;
  return fs.readdirSync(SESSION_ROOT, { recursive: true }).map(name => path.join(SESSION_ROOT, name)).filter(file => file.endsWith(".jsonl") && fs.statSync(file).isFile()).map(file => ({ file, mtimeMs: fs.statSync(file).mtimeMs })).filter(item => item.mtimeMs >= cutoff).sort((a, b) => b.mtimeMs - a.mtimeMs);
}

function textOf(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content.map(item => typeof item === "string" ? item : item?.text || "").filter(Boolean).join("\n");
}

function extract(file, maxChars = 18000) {
  const messages = [];
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    if (!line) continue;
    try {
      const row = JSON.parse(line); const payload = row.payload || row;
      if (!["user", "assistant"].includes(payload.role)) continue;
      const content = textOf(payload.content ?? payload.message?.content ?? payload.text);
      if (content.trim()) messages.push(`${payload.role}: ${content.trim()}`);
    } catch { /* malformed or non-message rollout records are ignored */ }
  }
  const body = messages.join("\n\n");
  return body.length > maxChars ? `${body.slice(0, maxChars)}\n\n[truncated by UMH ingestion]` : body;
}

export function ingestRecentCodexSessions(config, { root = process.cwd(), limit = 10, days = null, notIndexed = false } = {}) {
  const sessions = days === null ? newestFiles(Math.max(1, Number(limit) || 10)) : filesSinceDays(days); const results = [];
  for (const { file, mtimeMs } of sessions) {
    const sessionId = path.basename(file).replace(/\.jsonl$/u, "");
    const target = path.join(root, ".umh-memory", `codex-session-${sessionId}.json`);
    if ((notIndexed || days !== null) && fs.existsSync(target)) { results.push({ sessionId, file, status: "already-indexed", memoryId: `codex-session-${sessionId}` }); continue; }
    const body = extract(file); const digest = crypto.createHash("sha256").update(body).digest("hex").slice(0, 20);
    const content = `Source: ${file}\nModified: ${new Date(mtimeMs).toISOString()}\nDigest: ${digest}\n\n${body}`;
    const compressed = zlib.gzipSync(content, { level: 9 }).toString("base64");
    const receipt = writeMemory(config, { id: `codex-session-${sessionId}`, kind: "handoff", title: `Codex session ${sessionId}`, content: content.slice(0, 1200), contentEncoding: "gzip+base64", contentGzip: compressed, compression: { algorithm: "gzip", level: 9, originalBytes: Buffer.byteLength(content), compressedBytes: Buffer.byteLength(compressed, "base64") }, processing: { status: "ready-for-agent", model: "active-by-default", override: "task.model" } }, { root, actor: "umh.codex-ingest" });
    results.push({ sessionId, file, digest, status: receipt.status, memoryId: receipt.id || null });
  }
  return { contract: "umh.codex-memory.v1", owner: "umh", requested: days === null ? Number(limit) || 10 : null, days, notIndexed, ingested: results.filter(item => item.status === "written").length, skipped: results.filter(item => item.status === "already-indexed").length, results };
}

export function codexIngestionInventory({ limit = 10 } = {}) {
  return { source: SESSION_ROOT, selected: newestFiles(limit).map(item => ({ file: item.file, modifiedAt: new Date(item.mtimeMs).toISOString() })) };
}
