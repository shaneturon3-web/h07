import fs from "node:fs";
import path from "node:path";

export const PLUGINS_CONTRACT = "umh.plugins.v1";

export function pluginInventory(root, { enabled = null } = {}) {
  const manifest = path.join(root, "plugins", "manifest.json");
  const data = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, "utf8")) : { plugins: [] };
  const declared = new Map((data.plugins || []).map((plugin) => [plugin.id, plugin]));
  const directory = path.dirname(manifest);
  if (fs.existsSync(directory)) for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    const id = entry.name, plugin = declared.get(id) || { id, version: "unknown", contracts: [], optional: true };
    declared.set(id, { ...plugin, entry: plugin.entry || `./${id}/index.mjs`, discovered: true });
  }
  const allow = Array.isArray(enabled) && enabled.length ? new Set(enabled) : null;
  const plugins = [...declared.values()].map((plugin) => {
    const entry = path.resolve(directory, plugin.entry);
    const available = fs.existsSync(entry) && fs.statSync(entry).isFile();
    const isEnabled = allow ? allow.has(plugin.id) : true;
    return { ...plugin, path: entry, available, enabled: isEnabled, status: !available ? "invalid" : isEnabled ? "present" : "disabled" };
  });
  return { contract: PLUGINS_CONTRACT, plugins, invalid: plugins.filter((plugin) => !plugin.available).map((plugin) => plugin.id) };
}
