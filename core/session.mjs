import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const SESSION_CONTRACT = "h07.session.v1";
export const LEGACY_SESSION_CONTRACT = "umh.session.v1";

export function sessionStore(root) { return path.join(root, ".sessions"); }
export function transitionalSessionStore(root) { return path.join(root, ".h07-sessions"); }
export function legacySessionStore(root) { return path.join(root, ".umh-sessions"); }
function readFile(root, id) {
  const name = `${safeId(id)}.json`;
  const candidates = [path.join(sessionStore(root), name), path.join(transitionalSessionStore(root), name), path.join(legacySessionStore(root), name)];
  const target = candidates.find((candidate) => fs.existsSync(candidate));
  if (!target) throw new Error(`session not found: ${id}`);
  return target;
}
function file(root, id) { return path.join(sessionStore(root), `${id}.json`); }
function safeId(value) { return String(value).replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-|-$/g, "") || "session"; }

export function listSessions(root) {
  const records = new Map();
  for (const directory of [legacySessionStore(root), transitionalSessionStore(root), sessionStore(root)]) {
    if (!fs.existsSync(directory)) continue;
    for (const name of fs.readdirSync(directory).filter((entry) => entry.endsWith(".json"))) {
      try { const session = JSON.parse(fs.readFileSync(path.join(directory, name), "utf8")); records.set(session.id, { id: session.id, title: session.title, project: session.project, updatedAt: session.updatedAt, messageCount: session.messages.length }); } catch {}
    }
  }
  return [...records.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function createSession(root, { title = "New session", project = root, theme = null, layout = null } = {}) {
  const now = new Date().toISOString();
  const id = `${safeId(title).toLowerCase()}-${crypto.randomUUID().slice(0, 8)}`;
  const session = { contract: SESSION_CONTRACT, id, title, project, createdAt: now, updatedAt: now, messages: [], checkpoints: [], timeline: [], presentation: { theme, layout }, capabilities: { selected: [], pinned: [] } };
  fs.mkdirSync(sessionStore(root), { recursive: true });
  fs.writeFileSync(file(root, id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 });
  return session;
}

export function readSession(root, id) {
  const session = JSON.parse(fs.readFileSync(readFile(root, id), "utf8"));
  if (![SESSION_CONTRACT, LEGACY_SESSION_CONTRACT].includes(session.contract)) throw new Error("unsupported session contract");
  return session;
}

export function appendMessage(root, id, message) {
  const session = readSession(root, id);
  if (!message || !message.role || typeof message.content !== "string") throw new TypeError("role and content are required");
  session.messages.push({ id: crypto.randomUUID(), role: message.role, content: message.content, createdAt: new Date().toISOString(), owner: message.owner || null, classification: message.classification || "normal" });
  session.updatedAt = new Date().toISOString();
  fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 });
  return session;
}

export function bookmarkMessage(root, id, messageId, category = "notes") {
  if (!['notes', 'rules', 'skills', 'extraordinary'].includes(category)) throw new Error("unsupported bookmark category");
  const session = readSession(root, id); const message = session.messages.find((item) => item.id === messageId);
  if (!message) throw new Error("message not found"); if (message.classification === "noise") throw new Error("noise cannot be bookmarked");
  const bookmark = { id: crypto.randomUUID(), messageId, category, createdAt: new Date().toISOString() };
  session.bookmarks = [...(session.bookmarks || []).filter((item) => item.messageId !== messageId), bookmark]; session.updatedAt = bookmark.createdAt;
  fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 }); return bookmark;
}

export function bookmarkModule(root, id, { familyId, module, category = "notes" } = {}) {
  if (!['notes', 'rules', 'skills', 'extraordinary'].includes(category)) throw new Error("unsupported bookmark category");
  if (!familyId || !module || !/^[a-z0-9-]+$/.test(familyId) || !/^[a-zA-Z0-9._-]+$/.test(module)) throw new Error("invalid module target");
  const session = readSession(root, id); const now = new Date().toISOString(); const key = familyId + "/" + module;
  const bookmark = { id: crypto.randomUUID(), target: { kind: "module", familyId, module, path: key }, category, createdAt: now };
  session.bookmarks = [...(session.bookmarks || []).filter((item) => item.target?.path !== key), bookmark]; session.updatedAt = now;
  fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 }); return bookmark;
}

export function removeBookmark(root, id, bookmarkId) {
  const session = readSession(root, id); const before = (session.bookmarks || []).length;
  session.bookmarks = (session.bookmarks || []).filter((bookmark) => bookmark.id !== bookmarkId);
  if (session.bookmarks.length === before) throw new Error("bookmark not found");
  session.updatedAt = new Date().toISOString(); fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 });
  return { id: bookmarkId, status: "removed" };
}

export function addContextItem(root, id, { kind = "note", value, label = "" } = {}) {
  if (!['url', 'file', 'note', 'rule'].includes(kind)) throw new Error("unsupported context kind");
  if (typeof value !== "string" || !value.trim()) throw new TypeError("context value is required");
  const session = readSession(root, id); const item = { id: crypto.randomUUID(), kind, value: value.trim(), label: label.trim() || value.trim().slice(0, 72), createdAt: new Date().toISOString() };
  session.context = [...(session.context || []), item]; session.updatedAt = item.createdAt;
  fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 }); return item;
}

export function removeContextItem(root, id, contextId) {
  const session = readSession(root, id); const before = (session.context || []).length;
  session.context = (session.context || []).filter((item) => item.id !== contextId); if (session.context.length === before) throw new Error("context item not found");
  session.updatedAt = new Date().toISOString(); fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 }); return { id: contextId, status: "removed" };
}

export function pinIntegration(root, id, { kind, value } = {}) {
  if (!['provider', 'model', 'tool', 'computer-use'].includes(kind)) throw new Error("unsupported integration kind");
  if (typeof value !== "string" || !value.trim()) throw new TypeError("integration value is required");
  const session = readSession(root, id); const pin = { id: crypto.randomUUID(), kind, value: value.trim(), createdAt: new Date().toISOString() };
  session.integrations = [...(session.integrations || []).filter((item) => !(item.kind === pin.kind && item.value === pin.value)), pin]; session.updatedAt = pin.createdAt;
  fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 }); return pin;
}

export function unpinIntegration(root, id, integrationId) {
  const session = readSession(root, id); const before = (session.integrations || []).length;
  session.integrations = (session.integrations || []).filter((item) => item.id !== integrationId); if (session.integrations.length === before) throw new Error("integration pin not found");
  session.updatedAt = new Date().toISOString(); fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 }); return { id: integrationId, status: "unpinned" };
}

export function classifyMessage(root, id, messageId, classification) {
  if (!['normal', 'noise'].includes(classification)) throw new Error("unsupported classification");
  const session = readSession(root, id); const message = session.messages.find((item) => item.id === messageId);
  if (!message) throw new Error("message not found"); message.classification = classification;
  if (classification === "noise") session.bookmarks = (session.bookmarks || []).filter((item) => item.messageId !== messageId);
  session.updatedAt = new Date().toISOString(); fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 }); return message;
}

export function appendTimelineEvent(root, id, event) {
  const session = readSession(root, id);
  if (!event || typeof event.type !== "string") throw new TypeError("timeline event type is required");
  const entry = { id: crypto.randomUUID(), type: event.type, status: event.status || "observed", owner: event.owner || null, detail: event.detail || null, createdAt: new Date().toISOString() };
  session.timeline = [...(session.timeline || []), entry];
  session.updatedAt = entry.createdAt;
  fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 });
  return entry;
}

export function recordOperationReceipt(root, id, { operation, status, owner = null, detail = null } = {}) {
  if (!operation || !status) throw new TypeError("operation and status are required");
  const session = readSession(root, id); const receipt = { id: crypto.randomUUID(), operation, status, owner, detail, createdAt: new Date().toISOString() };
  session.receipts = [...(session.receipts || []), receipt]; session.updatedAt = receipt.createdAt;
  fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 }); return receipt;
}

export function requestPermission(root, id, { tool, action, reason = "" } = {}) {
  if (!tool || !action) throw new TypeError("tool and action are required");
  const session = readSession(root, id); const now = new Date().toISOString();
  const permission = { id: crypto.randomUUID(), tool, action, reason, status: "requested", requestedAt: now, decidedAt: null, consumedAt: null };
  session.permissions = [...(session.permissions || []), permission]; session.updatedAt = now;
  fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 });
  return permission;
}

export function decidePermission(root, id, permissionId, approved) {
  const session = readSession(root, id); const permission = (session.permissions || []).find((item) => item.id === permissionId);
  if (!permission) throw new Error("permission not found"); if (permission.status !== "requested") throw new Error("permission already decided");
  permission.status = approved === true ? "approved" : "denied"; permission.decidedAt = new Date().toISOString(); session.updatedAt = permission.decidedAt;
  fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 });
  return permission;
}

export function consumePermission(root, id, permissionId, { tool, action } = {}) {
  const session = readSession(root, id); const permission = (session.permissions || []).find((item) => item.id === permissionId);
  if (!permission || permission.status !== "approved") throw new Error("approved permission required");
  if (permission.tool !== tool || permission.action !== action) throw new Error("permission does not match tool action");
  permission.status = "consumed"; permission.consumedAt = new Date().toISOString(); session.updatedAt = permission.consumedAt;
  fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 });
  return permission;
}

export function configureSession(root, id, { model, owner, effort, theme, layout, selectedCapabilities, pinnedCapabilities } = {}) {
  const session = readSession(root, id);
  session.settings = { ...(session.settings || {}), ...(model === undefined ? {} : { model }), ...(owner === undefined ? {} : { owner }), ...(effort === undefined ? {} : { effort }) };
  session.presentation = { ...(session.presentation || {}), ...(theme === undefined ? {} : { theme }), ...(layout === undefined ? {} : { layout }) };
  session.capabilities = {
    selected: selectedCapabilities === undefined ? (session.capabilities?.selected || []) : selectedCapabilities,
    pinned: pinnedCapabilities === undefined ? (session.capabilities?.pinned || []) : pinnedCapabilities,
  };
  session.updatedAt = new Date().toISOString();
  fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 });
  return session;
}

export function createGoal(root, id, { title, tokenBudget = null } = {}) {
  if (typeof title !== "string" || !title.trim()) throw new TypeError("goal title is required");
  if (tokenBudget !== null && (!Number.isInteger(Number(tokenBudget)) || Number(tokenBudget) < 1)) throw new TypeError("tokenBudget must be a positive integer");
  const session = readSession(root, id); const now = new Date().toISOString(); const goal = { id: crypto.randomUUID(), title: title.trim(), status: "active", tokenBudget: tokenBudget === null ? null : Number(tokenBudget), createdAt: now, updatedAt: now, progress: 0 };
  session.goals = [...(session.goals || []), goal]; session.updatedAt = now; fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 }); return goal;
}

export function updateGoal(root, id, goalId, { status, progress } = {}) {
  const session = readSession(root, id); const goal = (session.goals || []).find((item) => item.id === goalId); if (!goal) throw new Error("goal not found");
  if (status !== undefined && !["active", "paused", "complete", "blocked"].includes(status)) throw new Error("unsupported goal status");
  if (progress !== undefined && (!Number.isFinite(Number(progress)) || Number(progress) < 0 || Number(progress) > 100)) throw new Error("progress must be 0 to 100");
  if (status !== undefined) goal.status = status; if (progress !== undefined) goal.progress = Number(progress); goal.updatedAt = new Date().toISOString(); session.updatedAt = goal.updatedAt;
  fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 }); return goal;
}

export function queueMessage(root, id, message, mode = "queue") {
  const session = readSession(root, id);
  if (!message || typeof message.content !== "string" || !message.content.trim()) throw new TypeError("message.content is required");
  const queued = { id: crypto.randomUUID(), content: message.content, mode, createdAt: new Date().toISOString(), status: "queued" };
  session.inbox = [...(session.inbox || []), queued]; session.updatedAt = queued.createdAt;
  fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 });
  return queued;
}

export function retryMessage(root, id, messageId) {
  const session = readSession(root, id);
  const original = session.messages.find(message => message.id === messageId);
  if (!original) throw new Error("message not found");
  return queueMessage(root, id, { content: original.content }, "retry");
}

export function checkpointSession(root, id, label = "checkpoint") {
  const session = readSession(root, id);
  const checkpoint = { id: crypto.randomUUID(), label, createdAt: new Date().toISOString(), messageCount: session.messages.length };
  session.checkpoints.push(checkpoint); session.updatedAt = checkpoint.createdAt;
  fs.writeFileSync(file(root, session.id), `${JSON.stringify(session, null, 2)}\n`, { mode: 0o600 });
  return checkpoint;
}
