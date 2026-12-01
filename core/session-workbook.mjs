export const WORKBOOK_CONTRACT = "umh.session-workbook.v1";

const FAMILIES = [
  ["core-work", "Core work", ["conversation.md", "model-selection.json", "session-memory.json"]],
  ["runtime", "Runtime", ["ownership.json", "execution-timeline.json", "permissions.json"]],
  ["context", "Context", ["workspace-index.json", "sources.md", "rules.md"]],
  ["integrations", "Integrations", ["providers.json", "tools.json", "computer-use.json"]],
  ["operations", "Operations", ["health.json", "receipts.json", "audit.md"]],
];

export function sessionWorkbook(session) {
  const populated = new Set([
    session.messages?.length && "conversation.md",
    session.settings?.model && "model-selection.json",
    session.timeline?.length && "execution-timeline.json",
    session.permissions?.length && "permissions.json",
    session.bookmarks?.length && "session-memory.json",
    session.context?.some((item) => item.kind !== "rule") && "sources.md",
    session.context?.some((item) => item.kind === "rule") && "rules.md",
    session.context?.some((item) => item.kind === "file") && "workspace-index.json",
    session.integrations?.some((item) => item.kind === "provider" || item.kind === "model") && "providers.json",
    session.integrations?.some((item) => item.kind === "tool") && "tools.json",
    session.integrations?.some((item) => item.kind === "computer-use") && "computer-use.json",
    session.checkpoints?.length && "receipts.json",
    session.receipts?.length && "audit.md",
    session.receipts?.length && "health.json",
  ].filter(Boolean));
  return { contract: WORKBOOK_CONTRACT, title: session.title, generatedAt: new Date().toISOString(), permissions: session.permissions || [], integrations: session.integrations || [], families: FAMILIES.map(([id, title, modules]) => ({ id, title, modules: modules.map((name) => ({ name, status: populated.has(name) ? "generated" : "ready", kind: name.endsWith(".md") ? "document" : "metadata" })) })) };
}

export function workbookView(session, kind) {
  const workbook = sessionWorkbook(session); const events = session.timeline || [];
  if (kind === "review-plan") return { contract: WORKBOOK_CONTRACT, kind, title: "Review plan: " + session.title, items: workbook.families.map((family, index) => ({ order: index + 1, family: family.title, generated: family.modules.filter((module) => module.status === "generated").map((module) => module.name), review: family.modules.filter((module) => module.status !== "generated").map((module) => module.name) })) };
  if (kind === "gantt") return { contract: WORKBOOK_CONTRACT, kind, title: "Gantt: " + session.title, lanes: workbook.families.map((family, index) => ({ family: family.title, start: index, duration: Math.max(1, family.modules.filter((module) => module.status === "generated").length), state: family.modules.some((module) => module.status === "generated") ? "active" : "ready" })) };
  if (kind === "report") return { contract: WORKBOOK_CONTRACT, kind, title: "Report: " + session.title, summary: { messages: session.messages?.length || 0, checkpoints: session.checkpoints?.length || 0, executionEvents: events.length, model: session.settings?.model || null }, latestEvents: events.slice(-10) };
  if (kind === "operations") { const receipts = session.receipts || []; const failed = receipts.filter((receipt) => ['failed', 'blocked', 'timeout'].includes(receipt.status)); return { contract: WORKBOOK_CONTRACT, kind, title: "Operations: " + session.title, health: failed.length ? "attention" : "ready", summary: { receipts: receipts.length, failed: failed.length, checkpoints: session.checkpoints?.length || 0, pendingPermissions: (session.permissions || []).filter((permission) => permission.status === 'requested').length }, latestReceipts: receipts.slice(-10) }; }
  if (kind === "summary") { const indexable = (session.messages || []).filter((message) => message.classification !== "noise"); const bookmarks = (session.bookmarks || []).map((bookmark) => bookmark.target?.kind === "module" ? { ...bookmark, label: bookmark.target.path, source: "module" } : { ...bookmark, label: indexable.find((message) => message.id === bookmark.messageId)?.content || null, source: "message" }).filter((bookmark) => bookmark.label); return { contract: WORKBOOK_CONTRACT, kind, title: "Summary: " + session.title, messageCount: indexable.length, bookmarks, categories: ['notes', 'rules', 'skills', 'extraordinary'].map((category) => ({ category, count: bookmarks.filter((bookmark) => bookmark.category === category).length })) }; }
  throw new Error("unsupported workbook view");
}
import fs from "node:fs";
import path from "node:path";
import { sessionStore } from "./session.mjs";


function safe(value) { return String(value).replace(/[^a-zA-Z0-9._-]+/g, "-"); }
function moduleContent(name, session) {
  if (name === "conversation.md") return (session.messages || []).map((message) => `## ${message.role}${message.owner ? ` · ${message.owner}` : ""}\n\n${message.content}\n`).join("\n") || "# Conversation\n\nNo messages yet.\n";
  if (name === "model-selection.json") return JSON.stringify(session.settings || {}, null, 2) + "\n";
  if (name === "execution-timeline.json") return JSON.stringify(session.timeline || [], null, 2) + "\n";
  if (name === "permissions.json") return JSON.stringify(session.permissions || [], null, 2) + "\n";
  if (name === "session-memory.json") return JSON.stringify({ bookmarks: session.bookmarks || [], indexableMessages: (session.messages || []).filter((message) => message.classification !== "noise").map((message) => message.id) }, null, 2) + "\n";
  if (name === "sources.md") return "# Sources\n\n" + (session.context || []).filter((item) => item.kind !== "rule").map((item) => `- ${item.kind}: ${item.value}`).join("\n") + "\n";
  if (name === "rules.md") return "# Rules\n\n" + (session.context || []).filter((item) => item.kind === "rule").map((item) => `- ${item.value}`).join("\n") + "\n";
  if (name === "workspace-index.json") return JSON.stringify({ files: (session.context || []).filter((item) => item.kind === "file") }, null, 2) + "\n";
  if (name === "providers.json") return JSON.stringify((session.integrations || []).filter((item) => item.kind === "provider" || item.kind === "model"), null, 2) + "\n";
  if (name === "tools.json") return JSON.stringify((session.integrations || []).filter((item) => item.kind === "tool"), null, 2) + "\n";
  if (name === "computer-use.json") return JSON.stringify((session.integrations || []).filter((item) => item.kind === "computer-use"), null, 2) + "\n";
  if (name === "receipts.json") return JSON.stringify({ checkpoints: session.checkpoints || [], receipts: session.receipts || [] }, null, 2) + "\n";
  if (name === "health.json") return JSON.stringify(workbookView(session, "operations"), null, 2) + "\n";
  if (name === "audit.md") return "# Audit\n\n" + (session.receipts || []).map((receipt) => `- ${receipt.createdAt} · ${receipt.operation} · ${receipt.status}`).join("\n") + "\n";
  return JSON.stringify({ contract: WORKBOOK_CONTRACT, module: name, sessionId: session.id, state: "ready", generatedAt: new Date().toISOString() }, null, 2) + "\n";
}

export function materializeWorkbook(root, session) {
  const workbook = sessionWorkbook(session); const base = path.join(sessionStore(root), "workbooks", safe(session.id)); const files = [];
  for (const family of workbook.families) {
    const directory = path.join(base, family.id); fs.mkdirSync(directory, { recursive: true });
    for (const module of family.modules) { const target = path.join(directory, module.name); fs.writeFileSync(target, moduleContent(module.name, session), { mode: 0o600 }); files.push(path.relative(root, target)); }
  }
  const manifest = path.join(base, "workbook.json"); fs.writeFileSync(manifest, JSON.stringify({ ...workbook, materializedAt: new Date().toISOString(), files }, null, 2) + "\n", { mode: 0o600 });
  return { ...workbook, status: "materialized", root: path.relative(root, base), files, manifest: path.relative(root, manifest) };
}

export function exportBookmarks(root, session, category = "all") {
  const summary = workbookView(session, "summary"); const selected = category === "all" ? summary.bookmarks : summary.bookmarks.filter((bookmark) => bookmark.category === category);
  if (category !== "all" && !['notes', 'rules', 'skills', 'extraordinary'].includes(category)) throw new Error("unsupported bookmark category");
  const base = path.join(sessionStore(root), "workbooks", safe(session.id), "bookmarks"); fs.mkdirSync(base, { recursive: true });
  const target = path.join(base, `${category}.md`); const text = `# Bookmarks: ${session.title}\n\n` + selected.map((bookmark) => `## ${bookmark.category} · ${bookmark.source}\n\n${bookmark.label}\n`).join("\n");
  fs.writeFileSync(target, text || "# Bookmarks\n", { mode: 0o600 }); return { contract: WORKBOOK_CONTRACT, status: "exported", category, count: selected.length, file: path.relative(root, target) };
}
