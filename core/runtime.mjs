import { spawn } from "node:child_process";
import path from "node:path";

// The runtime is the ownership boundary: discovery describes capabilities,
// runtime selects one owner and dispatches only through its adapter.
export const RUNTIME_CONTRACT = "umh.runtime.v1";

const DEFAULT_ADAPTERS = {
  "codex-integrated": { id: "codex-integrated", command: "./codex/bin/codex", args: ["exec", "--ephemeral", "--ignore-user-config", "--ignore-rules", "--sandbox", "read-only", "--skip-git-repo-check"] },
};

export function createRuntime(config, { adapters = {}, spawnImpl = spawn, enabled = null, root = process.cwd() } = {}) {
  const registry = { ...DEFAULT_ADAPTERS, ...(config.runtime?.adapters || {}), ...adapters };
  if (Array.isArray(enabled) && enabled.length) for (const owner of Object.keys(registry)) if (!enabled.includes(owner)) delete registry[owner];
  return {
    contract: RUNTIME_CONTRACT,
    owners: Object.keys(registry),
    plan(task, market) { return planTask(task, market, registry); },
    execute(plan) { return executePlan(plan, registry, spawnImpl, root); },
  };
}

export function planTask(task, market, adapters = DEFAULT_ADAPTERS) {
  if (!task || typeof task !== "object") throw new TypeError("task must be an object");
  if (!task.prompt || typeof task.prompt !== "string") throw new TypeError("task.prompt is required");
  const candidates = (market?.merged || []).filter((item) => !task.capability || item.canonicalId === task.capability || item.name === task.capability);
  const requestedOwner = task.owner === "codex" ? "codex-integrated" : task.owner;
  const owner = requestedOwner || candidates.flatMap((item) => item.owners || [item.owner]).find((id) => adapters[id]) || (!task.capability && "codex-integrated");
  if (!owner || !adapters[owner]) return { contract: RUNTIME_CONTRACT, status: "blocked", reason: "no compatible owner", candidates: candidates.map((x) => x.canonicalId) };
  return { contract: RUNTIME_CONTRACT, status: "planned", owner, capability: task.capability || null, model: task.model || null, prompt: task.prompt, candidates: candidates.map((x) => x.canonicalId) };
}

function executePlan(plan, adapters, spawnImpl, root) {
  if (plan.status !== "planned") return { ...plan, status: "blocked" };
  const adapter = adapters[plan.owner];
  const args = [...(adapter.args || []), ...(plan.model ? ["--model", plan.model] : []), plan.prompt];
  return new Promise((resolve) => {
    const env = { ...process.env, ...(adapter.env || {}) };
    if (adapter.codexHome) env.CODEX_HOME = path.resolve(root, adapter.codexHome);
    const cwd = adapter.cwd ? path.resolve(root, adapter.cwd) : root;
    const child = spawnImpl(adapter.command, args, { stdio: ["ignore", "pipe", "pipe"], cwd, env });
    let stdout = ""; let stderr = ""; let settled = false;
    const command = [adapter.command, ...args];
    const finish = (result) => { if (settled) return; settled = true; clearTimeout(timeout); resolve(result); };
    const timeout = setTimeout(() => {
      child.kill?.("SIGTERM");
      finish({ ...plan, status: "failed", error: `runtime timed out after ${adapter.timeoutMs || 60000}ms`, stdout, stderr, command });
    }, adapter.timeoutMs || 60000);
    child.stdout?.on("data", (chunk) => { stdout += chunk; });
    child.stderr?.on("data", (chunk) => { stderr += chunk; });
    child.on("error", (error) => finish({ ...plan, status: "failed", error: error.message, command }));
    child.on("close", (code) => finish({ ...plan, status: code === 0 ? "completed" : "failed", code, stdout, stderr, command }));
  });
}
