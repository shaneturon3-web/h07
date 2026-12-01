import { spawn } from "node:child_process";
import path from "node:path";

export const TERMINAL_CONTRACT = "umh.terminal.v1";

function contained(root, cwd) {
  const base = path.resolve(root);
  const target = path.resolve(base, cwd || ".");
  if (target !== base && !target.startsWith(`${base}${path.sep}`)) throw new Error("terminal cwd escapes workspace");
  return target;
}

export function terminalPlan(input, { root = process.cwd() } = {}) {
  if (!input || typeof input.command !== "string" || !input.command.trim()) return { contract: TERMINAL_CONTRACT, status: "invalid", reason: "command is required" };
  try { return { contract: TERMINAL_CONTRACT, status: "planned", command: input.command, cwd: contained(root, input.cwd), owner: "terminal", timeoutMs: Math.min(Math.max(Number(input.timeoutMs) || 30_000, 100), 120_000) }; }
  catch (error) { return { contract: TERMINAL_CONTRACT, status: "blocked", reason: error.message }; }
}

export function executeTerminal(plan, { spawnImpl = spawn } = {}) {
  if (plan.status !== "planned") return Promise.resolve(plan);
  return new Promise((resolve) => {
    const child = spawnImpl("/bin/sh", ["-lc", plan.command], { cwd: plan.cwd, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = ""; let stderr = ""; let done = false;
    const finish = (result) => { if (!done) { done = true; clearTimeout(timer); resolve({ ...plan, ...result }); } };
    const timer = setTimeout(() => { child.kill("SIGTERM"); finish({ status: "timeout", ok: false, stdout, stderr }); }, plan.timeoutMs);
    child.stdout.on("data", (chunk) => { stdout += chunk; }); child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", (error) => finish({ status: "failed", ok: false, stdout, stderr, error: error.message }));
    child.on("close", (code) => finish({ status: code === 0 ? "completed" : "failed", ok: code === 0, code, stdout, stderr }));
  });
}
