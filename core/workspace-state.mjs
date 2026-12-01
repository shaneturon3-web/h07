import fs from "node:fs";
import path from "node:path";
import { sessionStore } from "./session.mjs";

export const WORKSPACE_STATE_CONTRACT = "umh.workspace-state.v1";

function stateRoot(root) { return path.join(root, ".umh-state"); }
function readJson(file, fallback) { try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; } }

export function workspaceState(root, { source = "umh" } = {}) {
  const directory = stateRoot(root);
  fs.mkdirSync(directory, { recursive: true });
  const sessions = readJson(path.join(sessionStore(root), "index.json"), null);
  return { contract: WORKSPACE_STATE_CONTRACT, owner: "h07", source, root: directory, stores: { sessions: sessionStore(root), memory: path.join(root, ".umh-memory"), receipts: path.join(root, ".umh-receipts"), actions: path.join(directory, "actions.jsonl"), themes: path.join(root, "themes") }, index: sessions || { status: "derived", source: ".sessions" } };
}

export function writeWorkspaceReceipt(root, receipt) {
  const directory = stateRoot(root); fs.mkdirSync(directory, { recursive: true });
  const file = path.join(directory, "receipts.jsonl"); const record = { contract: WORKSPACE_STATE_CONTRACT, ...receipt, createdAt: receipt.createdAt || new Date().toISOString() };
  fs.appendFileSync(file, `${JSON.stringify(record)}\n`, { mode: 0o600 }); return record;
}
