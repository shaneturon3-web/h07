import fs from "node:fs";
import path from "node:path";
import { workspaceState } from "./workspace-state.mjs";

export const ACTION_USAGE_CONTRACT = "umh.action-usage.v1";

export function recordAction(root, action, details = {}) {
  const state = workspaceState(root, { source: details.surface || "umh" });
  const record = { contract: ACTION_USAGE_CONTRACT, action: String(action), surface: details.surface || "unknown", theme: details.theme || null, provider: details.provider || null, model: details.model || null, success: details.success ?? null, durationMs: details.durationMs ?? null, createdAt: new Date().toISOString() };
  fs.appendFileSync(state.stores.actions, `${JSON.stringify(record)}\n`, { mode: 0o600 }); return record;
}

export function actionUsage(root, { limit = 100 } = {}) {
  const file = path.join(workspaceState(root).root, "actions.jsonl"); if (!fs.existsSync(file)) return { contract: ACTION_USAGE_CONTRACT, total: 0, actions: [], frequent: [] };
  const rows = fs.readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean).flatMap(line => { try { return [JSON.parse(line)]; } catch { return []; } });
  const counts = new Map(); for (const row of rows) counts.set(row.action, (counts.get(row.action) || 0) + 1);
  const frequent = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([action, count]) => ({ action, count }));
  return { contract: ACTION_USAGE_CONTRACT, total: rows.length, actions: rows.slice(-Math.max(1, Number(limit) || 100)), frequent };
}
