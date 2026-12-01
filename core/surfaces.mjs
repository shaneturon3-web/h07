import fs from "node:fs";
import path from "node:path";

export const SURFACES_CONTRACT = "h07.surfaces.v1";

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return null; }
}

export function discoverSurfaces(root) {
  const directory = path.join(root, "surfaces");
  if (!fs.existsSync(directory)) return { contract: SURFACES_CONTRACT, surfaces: [], invalid: [] };
  const surfaces = [], invalid = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const file = path.join(directory, entry.name, "surface.json");
    const surface = readJson(file);
    if (!surface || typeof surface.id !== "string" || typeof surface.themeId !== "string" || typeof surface.kernel !== "string") {
      invalid.push({ id: entry.name, path: file, reason: "surface.json requires id, themeId, and kernel" });
      continue;
    }
    surfaces.push({ ...surface, path: file, available: true });
  }
  return { contract: SURFACES_CONTRACT, surfaces, invalid };
}

export function readSelectedSurface(root) {
  try { return JSON.parse(fs.readFileSync(path.join(root, "state", "selected-surface.json"), "utf8")).id || null; } catch { return null; }
}

export function surfaceView(root, selected = readSelectedSurface(root)) {
  const inventory = discoverSurfaces(root);
  const active = selected && inventory.surfaces.some((surface) => surface.id === selected) ? selected : inventory.surfaces[0]?.id || null;
  return { ...inventory, active, selected: inventory.surfaces.find((surface) => surface.id === active) || null };
}

export function selectSurface(root, id) {
  const view = surfaceView(root, id);
  if (!view.selected || view.selected.id !== id) throw new Error(`surface not found: ${id}`);
  const directory = path.join(root, "state");
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, "selected-surface.json"), `${JSON.stringify({ id, updatedAt: new Date().toISOString() }, null, 2)}\n`, { mode: 0o600 });
  return { ...view.selected, selected: true };
}
