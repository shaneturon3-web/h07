import fs from "node:fs";
import path from "node:path";

export const WORKSPACE_CONTRACT = "umh.workspace.v1";
const SKIP = new Set([".git", "node_modules", ".umh-receipts"]);

function contained(root, relative) {
  const absolute = path.resolve(root, relative || ".");
  if (absolute !== path.resolve(root) && !absolute.startsWith(path.resolve(root) + path.sep)) throw new Error("path escapes workspace");
  return absolute;
}

export function listWorkspace(root, relative = ".", { limit = 200 } = {}) {
  const directory = contained(root, relative);
  if (!fs.existsSync(directory) || !fs.statSync(directory).isDirectory()) throw new Error("workspace directory not found");
  const entries = fs.readdirSync(directory, { withFileTypes: true }).filter(entry => !SKIP.has(entry.name)).slice(0, limit);
  return { contract: WORKSPACE_CONTRACT, path: path.relative(root, directory) || ".", entries: entries.map(entry => ({ name: entry.name, type: entry.isDirectory() ? "directory" : "file", path: path.relative(root, path.join(directory, entry.name)) })) };
}

export function statWorkspace(root, relative) {
  const target = contained(root, relative);
  if (!fs.existsSync(target)) throw new Error("workspace path not found");
  const stat = fs.statSync(target); return { contract: WORKSPACE_CONTRACT, path: path.relative(root, target) || ".", type: stat.isDirectory() ? "directory" : "file", size: stat.size, modifiedAt: stat.mtime.toISOString() };
}

export function treeWorkspace(root, relative = ".", { depth = 2, limit = 500 } = {}) {
  const base = contained(root, relative); const entries = []; const maximumDepth = Math.min(8, Math.max(0, Number(depth)));
  function walk(directory, level) { if (entries.length >= limit || level > maximumDepth) return; for (const item of fs.readdirSync(directory, { withFileTypes: true })) { if (SKIP.has(item.name) || entries.length >= limit) continue; const full = path.join(directory, item.name); const type = item.isDirectory() ? "directory" : "file"; entries.push({ path: path.relative(root, full), type, depth: level }); if (type === "directory") walk(full, level + 1); } }
  walk(base, 0); return { contract: WORKSPACE_CONTRACT, path: path.relative(root, base) || ".", entries, truncated: entries.length >= limit };
}

export function readWorkspace(root, relative, { offset = 1, limit = 500 } = {}) {
  const file = contained(root, relative);
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) throw new Error("workspace file not found");
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  const start = Math.max(1, Number(offset));
  const page = lines.slice(start - 1, start - 1 + Math.min(5000, Number(limit)));
  return { contract: WORKSPACE_CONTRACT, path: path.relative(root, file), offset: start, lines: page.length, eof: start - 1 + page.length >= lines.length, text: page.join("\n") };
}

export function searchWorkspace(root, query, { limit = 100 } = {}) {
  if (!query?.trim()) throw new Error("query is required");
  const matches = [];
  function walk(directory) {
    if (matches.length >= limit) return;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (SKIP.has(entry.name)) continue;
      const full = path.join(directory, entry.name);
      const relative = path.relative(root, full);
      if (entry.name.toLowerCase().includes(query.toLowerCase()) || relative.toLowerCase().includes(query.toLowerCase())) matches.push({ path: relative, type: entry.isDirectory() ? "directory" : "file" });
      if (entry.isDirectory()) walk(full);
      if (matches.length >= limit) return;
    }
  }
  walk(path.resolve(root));
  return { contract: WORKSPACE_CONTRACT, query, matches, truncated: matches.length >= limit };
}
