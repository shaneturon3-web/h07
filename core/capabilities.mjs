export const CAPABILITIES_CONTRACT = "umh.capabilities.v1";
const id = (item) => item.canonicalId || item.id || item.name;
const text = (item) => [item.name, item.title, item.description, item.kind, item.owner, ...(item.tags || [])].filter(Boolean).join(" ").toLowerCase();

export function searchCapabilities(items = [], query = "", filters = {}) {
  const needle = String(query || "").trim().toLowerCase();
  return items.filter((item) => item.available !== false &&
    (!needle || text(item).includes(needle)) &&
    (!filters.kind || item.kind === filters.kind) &&
    (!filters.owner || item.owner === filters.owner) &&
    (!filters.risk || item.risk === filters.risk));
}

export function capabilityView(items = [], state = {}) {
  const pick = (key) => new Set(state[key] || []);
  const selected = pick("selected"), pinned = pick("pinned"), used = pick("used");
  return { contract: CAPABILITIES_CONTRACT, available: items.filter((item) => item.available !== false),
    selected: items.filter((item) => selected.has(id(item))), pinned: items.filter((item) => pinned.has(id(item))),
    used: items.filter((item) => used.has(id(item))) };
}
