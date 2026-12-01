export const MENU_CONTRACT = "umh.menu.v1";

const defaultItems = [
  { id: "start", label: "Start", target: "task", order: 10 },
  { id: "sessions", label: "Sessions", target: "sessions", order: 20 },
  { id: "capabilities", label: "Capabilities", target: "capabilitySearch", order: 30 },
  { id: "agents", label: "Agents", target: "agents", order: 40 },
  { id: "projects", label: "Projects", target: "sessions", order: 50 },
  { id: "memory", label: "Memory", target: "memory", order: 60 },
  { id: "jobs", label: "Jobs", target: "jobs", order: 70 },
  { id: "settings", label: "Settings", target: "settings", order: 90 },
];

export function menuView({ items = defaultItems, available = {}, pinned = [] } = {}) {
  const pins = new Set(pinned);
  const visible = items.filter((item) => item.enabled !== false && available[item.target] !== false)
    .map((item) => ({ ...item, pinned: pins.has(item.id) }))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || (a.order || 0) - (b.order || 0));
  return { contract: MENU_CONTRACT, items: visible, hidden: items.filter((item) => !visible.includes(item)) };
}
