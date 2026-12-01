import fs from "node:fs";
import path from "node:path";

const SKIP = new Set(["node_modules", ".git", "__pycache__", ".venv"]);

function exists(file) {
  try {
    return fs.existsSync(file);
  } catch {
    return false;
  }
}

function files(root, maxDepth = 4, out = []) {
  if (!exists(root) || maxDepth < 0) return out;
  let entries;
  try {
    entries = fs.readdirSync(root, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) files(full, maxDepth - 1, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return undefined;
  }
}

function classify(file) {
  const base = path.basename(file).toLowerCase();
  if (base === ".mcp.json" || base === "mcp.json") return "mcp";
  if (base === "marketplace.json") return "marketplace";
  if (base === "plugin.json") return "plugin";
  if (base === "hooks.json" || base.includes("hooks")) return "hook";
  if (base === "skill.md" || file.endsWith("/skills/SKILL.md")) return "skill";
  if (base.endsWith(".toml") && file.includes("/agents/")) return "agent";
  if (base.startsWith("slash") || base.includes("command")) return "command";
  return undefined;
}

export function discoverRoute(route) {
  const inventory = {
    id: route.id,
    owner: route.owner,
    kind: route.kind,
    path: route.path,
    available: exists(route.path),
    components: [],
  };
  if (!inventory.available) return inventory;
  for (const file of files(route.path)) {
    const kind = classify(file);
    if (!kind) continue;
    const item = { kind, path: file };
    if (kind === "mcp" || kind === "marketplace" || kind === "plugin") {
      const data = readJson(file);
      if (data) {
        item.name = data.name || path.basename(path.dirname(file));
        if (kind === "mcp") item.servers = Object.keys(data.mcpServers || {});
        if (kind === "marketplace") item.plugins = (data.plugins || []).map((p) => p.name);
        if (kind === "plugin") item.version = data.version;
      }
    }
    inventory.components.push(item);
  }
  return inventory;
}

export function discover(config) {
  const routes = [...(config.routes || []), ...(config.remoteRoutes || [])];
  const inventories = routes.map(discoverRoute);
  const all = inventories.flatMap((route) =>
    route.components.map((component) => ({ ...component, route: route.id, owner: route.owner })),
  );
  return {
    generatedAt: new Date().toISOString(),
    routes: inventories,
    counts: {
      routes: inventories.length,
      availableRoutes: inventories.filter((r) => r.available).length,
      components: all.length,
      mcp: all.filter((x) => x.kind === "mcp").length,
      skills: all.filter((x) => x.kind === "skill").length,
      plugins: all.filter((x) => x.kind === "plugin").length,
      hooks: all.filter((x) => x.kind === "hook").length,
      commands: all.filter((x) => x.kind === "command").length
    },
    components: all
  };
}
