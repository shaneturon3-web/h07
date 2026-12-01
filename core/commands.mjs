import { spawnSync } from "node:child_process";
import { ingestRecentCodexSessions } from "./codex-memory.mjs";

export function discoverCommands() {
  const result = spawnSync("cce", ["commands", "list"], { encoding: "utf8", timeout: 30_000 });
  return {
    provider: "cce",
    available: result.status === 0,
    output: (result.stdout || result.stderr || "").trim()
  };
}

export function parseSlashCommand(input) {
  const value = String(input || "").trim();
  const match = value.match(/^\/ingest\s+(?:(\.codex)(?:\s+(?:last\s+)?(\d+)\s+sessions?)?|sessions?\s+(\d+)\s+days?)(?:\s+(not\s+indexed\s+yet))?\s*$/iu);
  if (!match) return { status: "unsupported", input: value };
  return { status: "parsed", command: "ingest", source: match[1] || ".codex", limit: match[2] ? Number(match[2]) : null, days: match[3] ? Number(match[3]) : null, notIndexed: Boolean(match[4]) };
}

export function executeSlashCommand(config, input, { root = process.cwd() } = {}) {
  const parsed = parseSlashCommand(input);
  if (parsed.status !== "parsed") return parsed;
  return ingestRecentCodexSessions(config, { root, limit: parsed.limit || 10, days: parsed.days, notIndexed: parsed.notIndexed });
}
