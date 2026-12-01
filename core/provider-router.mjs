import fs from "node:fs";
import { execFileSync } from "node:child_process";

const registryPath = process.env.UMH_PROVIDER_REGISTRY || "";
const service = "dsh-model-gateway.service";

function parseRegistry(text) {
  const providers = {};
  let current;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.split("#", 1)[0].replace(/\s+$/, "");
    const trimmed = line.trim();
    if (!trimmed || trimmed === "providers:") continue;
    if (/^  [^\s].*:$/.test(line)) {
      current = line.trim().slice(0, -1);
      providers[current] = {};
      continue;
    }
    if (current && /^    [^\s].*:/.test(line)) {
      const [key, ...rest] = trimmed.split(":");
      let value = rest.join(":").trim();
      if (value === "true" || value === "false") value = value === "true";
      else if (value.startsWith("[") && value.endsWith("]")) value = value.slice(1, -1).split(",").map((item) => item.trim()).filter(Boolean);
      providers[current][key] = value;
    }
  }
  return providers;
}

function serviceState() {
  try {
    return execFileSync("systemctl", ["--user", "is-active", service], { encoding: "utf8", timeout: 2000 }).trim();
  } catch {
    return "inactive";
  }
}

function health() {
  try {
    const output = execFileSync("curl", ["-fsS", "--max-time", "1", "http://127.0.0.1:8790/health"], { encoding: "utf8", timeout: 2000 });
    return JSON.parse(output);
  } catch {
    return null;
  }
}

export function providerRouterInventory({ registry = registryPath } = {}) {
  let providers = {};
  try { providers = parseRegistry(fs.readFileSync(registry, "utf8")); } catch {}
  const state = serviceState();
  const liveHealth = health();
  return {
    contract: "umh.provider-router.v1",
    source: registry,
    service,
    serviceState: state,
    health: liveHealth ? { reachable: true, ...liveHealth } : { reachable: false },
    providers: Object.entries(providers).map(([id, item]) => ({
      id,
      enabled: item.enabled === true,
      verified: item.verified === true,
      endpointConfigured: Boolean(item.endpoint && item.endpoint !== "unknown"),
      models: Array.isArray(item.models) ? item.models.filter((model) => model !== "unknown") : [],
      sessionContinuity: item.sessionContinuity || "unknown",
      routeState: item.enabled === true && item.verified === true && item.endpoint && item.endpoint !== "unknown" ? "eligible" : "declared-not-eligible",
    })),
  };
}
