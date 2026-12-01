import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const ENGINEERING_CONTRACT = "harness.engineering.v1";
const userDefaults = { theme: "spartan", layout: "chat-focus", project: null, capabilities: [] };
const engineeringDefaults = { enabledPlugins: [], enabledAdapters: [], experimental: false };

function file(root, scope) { return path.join(root, `.harness-${scope}`, "settings.json"); }
function read(root, scope, defaults) {
  try { return { ...defaults, ...JSON.parse(fs.readFileSync(file(root, scope), "utf8")) }; }
  catch { return { ...defaults }; }
}
function write(root, scope, defaults, input) {
  const previous = read(root, scope, defaults);
  const allowed = scope === "user"
    ? ["theme", "layout", "project", "capabilities"]
    : ["enabledPlugins", "enabledAdapters", "experimental"];
  const settings = { ...previous, ...Object.fromEntries(allowed.filter((key) => input?.[key] !== undefined).map((key) => [key, input[key]])) };
  const directory = path.dirname(file(root, scope)); fs.mkdirSync(directory, { recursive: true });
  const temporary = `${file(root, scope)}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, `${JSON.stringify(settings, null, 2)}\n`, { mode: 0o600 });
  fs.renameSync(temporary, file(root, scope));
  const receipt = { id: crypto.randomUUID(), scope, operation: "settings.update", previous, next: settings, createdAt: new Date().toISOString() };
  fs.appendFileSync(path.join(directory, "receipts.jsonl"), `${JSON.stringify(receipt)}\n`, { mode: 0o600 });
  return { settings, receipt };
}

export function userSettings(root) { return { contract: `${ENGINEERING_CONTRACT}.user`, settings: read(root, "user", userDefaults) }; }
export function engineeringSettings(root) { return { contract: `${ENGINEERING_CONTRACT}.engineering`, settings: read(root, "engineering", engineeringDefaults) }; }
export function updateUserSettings(root, input) { return { contract: `${ENGINEERING_CONTRACT}.user`, ...write(root, "user", userDefaults, input) }; }
export function updateEngineeringSettings(root, input) { return { contract: `${ENGINEERING_CONTRACT}.engineering`, ...write(root, "engineering", engineeringDefaults, input) }; }

export function rollbackSettings(root, receiptId) {
  for (const scope of ["user", "engineering"]) {
    const receiptFile = path.join(root, `.harness-${scope}`, "receipts.jsonl");
    if (!fs.existsSync(receiptFile)) continue;
    const receipt = fs.readFileSync(receiptFile, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)).find((item) => item.id === receiptId);
    if (receipt) return { ...write(root, scope, scope === "user" ? userDefaults : engineeringDefaults, receipt.previous), status: "rolled-back", receiptId };
  }
  throw new Error(`receipt not found: ${receiptId}`);
}

export function engineeringInventory(root) {
  const folders = ["plugins", "adapters", "capabilities", "providers", "themes"];
  const inventory = folders.flatMap((folder) => {
    const directory = path.join(root, folder);
    if (!fs.existsSync(directory)) return [];
    return fs.readdirSync(directory, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => ({
      id: entry.name, kind: folder.slice(0, -1), owner: "harness", path: path.join(directory, entry.name), status: "present",
    }));
  });
  return { contract: ENGINEERING_CONTRACT, inventory, user: userSettings(root), engineering: engineeringSettings(root) };
}
