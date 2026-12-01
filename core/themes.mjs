import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const THEMES_CONTRACT = "umh.themes.v1";

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return null; }
}

export function discoverThemes(root) {
  const directory = path.join(root, "themes");
  if (!fs.existsSync(directory)) return { contract: THEMES_CONTRACT, themes: [], invalid: [] };
  const themes = [], invalid = [];
  for (const name of fs.readdirSync(directory, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name)) {
    const file = path.join(directory, name, "theme.json");
    const theme = readJson(file);
    if (!theme || typeof theme.id !== "string") { invalid.push({ id: name, path: file, reason: "invalid theme.json" }); continue; }
    themes.push({ ...theme, id: theme.id, path: file, available: true });
  }
  return { contract: THEMES_CONTRACT, themes, invalid };
}

export function readSelectedTheme(root) {
  const file = path.join(root, "state", "selected-theme.json");
  try { const data = JSON.parse(fs.readFileSync(file, "utf8")); return typeof data?.id === "string" ? data.id : null; } catch { return null; }
}

export function writeSelectedTheme(root, id) {
  const dir = path.join(root, "state");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "selected-theme.json"), `${JSON.stringify({ id, updatedAt: new Date().toISOString() }, null, 2)}\n`, { mode: 0o600 });
}

export function themeView(root, selected = readSelectedTheme(root)) {
  const inventory = discoverThemes(root);
  const active = selected && inventory.themes.find((theme) => theme.id === selected)
    ? selected : inventory.themes[0]?.id || null;
  return { ...inventory, active, selected: inventory.themes.find((theme) => theme.id === active) || null };
}

export function validateTheme(theme) {
  if (!theme || typeof theme !== "object" || typeof theme.id !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(theme.id))
    return { valid: false, errors: ["id must be lowercase kebab-case"] };
  if (theme.layout !== undefined && (typeof theme.layout !== "object" || theme.layout === null || Array.isArray(theme.layout)))
    return { valid: false, errors: ["layout must be an object"] };
  if (theme.panels !== undefined && (typeof theme.panels !== "object" || Array.isArray(theme.panels)))
    return { valid: false, errors: ["panels must be an object"] };
  return { valid: true, errors: [] };
}

export function writeTheme(root, theme, { overwrite = false } = {}) {
  const validation = validateTheme(theme);
  if (!validation.valid) throw new Error(validation.errors.join("; "));
  const directory = path.join(root, "themes", theme.id), file = path.join(directory, "theme.json");
  if (fs.existsSync(file) && !overwrite) throw new Error(`theme already exists: ${theme.id}`);
  fs.mkdirSync(directory, { recursive: true });
  const receipt = { id: crypto.randomUUID(), operation: "theme.write", theme: theme.id, previous: fs.existsSync(file), createdAt: new Date().toISOString() };
  fs.writeFileSync(file, `${JSON.stringify(theme, null, 2)}\n`, { mode: 0o600 });
  return { ...receipt, path: file, status: "written" };
}

export function removeTheme(root, id) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(String(id))) throw new Error("invalid theme id");
  const file = path.join(root, "themes", id, "theme.json");
  if (!fs.existsSync(file)) throw new Error(`theme not found: ${id}`);
  const backup = fs.readFileSync(file, "utf8");
  fs.renameSync(path.dirname(file), `${path.dirname(file)}.disabled-${crypto.randomUUID().slice(0, 8)}`);
  return { operation: "theme.remove", theme: id, status: "disabled", backup, createdAt: new Date().toISOString() };
}
