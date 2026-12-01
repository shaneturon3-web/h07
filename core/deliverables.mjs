import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { materializeWorkbook, workbookView } from "./session-workbook.mjs";

export const DELIVERABLES_CONTRACT = "umh.deliverables.v1";

function directory(root) { return path.join(root, ".umh-deliverables"); }
function indexFile(root) { return path.join(directory(root), "index.json"); }
function readIndex(root) { try { return JSON.parse(fs.readFileSync(indexFile(root), "utf8")); } catch { return { contract: DELIVERABLES_CONTRACT, deliverables: [] }; } }
function writeIndex(root, index) { fs.mkdirSync(directory(root), { recursive: true }); fs.writeFileSync(indexFile(root), `${JSON.stringify(index, null, 2)}\n`, { mode: 0o600 }); }
function safe(value) { return String(value).replace(/[^a-zA-Z0-9._-]+/g, "-"); }
function contained(root, relative) { const target = path.resolve(root, relative); if (!target.startsWith(path.resolve(root) + path.sep)) throw new Error("deliverable path escapes workspace"); return target; }

export function listDeliverables(root, { sessionId } = {}) { const index = readIndex(root); return { ...index, deliverables: index.deliverables.filter((item) => !sessionId || item.sessionId === sessionId) }; }

export function exportSessionDeliverable(root, session, { kind = "dossier", title } = {}) {
  if (!["dossier", "workbook"].includes(kind)) throw new Error("unsupported deliverable kind");
  const workbook = materializeWorkbook(root, session); const now = new Date().toISOString(); let file;
  if (kind === "workbook") file = workbook.manifest;
  else {
    const base = path.join(root, ".umh-deliverables", safe(session.id)); fs.mkdirSync(base, { recursive: true });
    const report = workbookView(session, "report"); const operations = workbookView(session, "operations");
    const target = path.join(base, "dossier.md");
    const text = `# ${session.title}\n\n## Report\n\n- Messages: ${report.summary.messages}\n- Checkpoints: ${report.summary.checkpoints}\n- Execution events: ${report.summary.executionEvents}\n\n## Operations\n\n- Health: ${operations.health}\n- Receipts: ${operations.summary.receipts}\n- Failed: ${operations.summary.failed}\n\n## Workbook\n\n${workbook.files.map((item) => `- ${item}`).join("\n")}\n`;
    fs.writeFileSync(target, text, { mode: 0o600 }); file = path.relative(root, target);
  }
  const index = readIndex(root); const record = { id: crypto.randomUUID(), title: title || `${session.title} ${kind}`, sessionId: session.id, kind, file, mimeType: file.endsWith(".json") ? "application/json" : "text/markdown", createdAt: now };
  index.deliverables = [record, ...index.deliverables]; writeIndex(root, index); return { contract: DELIVERABLES_CONTRACT, status: "exported", deliverable: record };
}

export function readDeliverable(root, id) { const item = readIndex(root).deliverables.find((record) => record.id === id); if (!item) throw new Error("deliverable not found"); const target = contained(root, item.file); if (!fs.existsSync(target)) throw new Error("deliverable file is missing"); return { contract: DELIVERABLES_CONTRACT, ...item, content: fs.readFileSync(target, "utf8") }; }
