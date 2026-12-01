import crypto from "node:crypto";
import { readWorkspace } from "./workspace.mjs";
import { mutationPlan, applyMutation } from "./mutation.mjs";

export const EDITOR_CONTRACT = "umh.editor.v1";
const version = (text) => crypto.createHash("sha256").update(text).digest("hex");

export function openDocument(root, file) {
  const document = readWorkspace(root, file, { offset: 1, limit: 5000 });
  if (!document.eof) throw new Error("editor refuses files larger than 5000 lines");
  return { contract: EDITOR_CONTRACT, status: "opened", path: document.path, content: document.text, version: version(document.text), lines: document.lines };
}

export function saveDocument(root, { path, content, expectedVersion } = {}) {
  if (typeof content !== "string" || !path) throw new TypeError("path and content are required");
  const current = openDocument(root, path);
  if (expectedVersion && current.version !== expectedVersion) return { ...current, status: "conflict", reason: "document changed on disk" };
  const result = applyMutation(mutationPlan("create-file", { path, content }, { owner: "editor", reason: "editor save" }), { approved: true, root });
  return result.status === "applied" ? openDocument(root, path) : { contract: EDITOR_CONTRACT, ...result };
}
