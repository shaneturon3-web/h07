#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { discover } from "../core/discovery.mjs";
import { inspectMemory } from "../core/memory.mjs";
import { discoverCommands } from "../core/commands.mjs";
import { marketView } from "../core/market.mjs";
import { createKernel } from "../core/kernel.mjs";
import { healthCheck } from "../core/health.mjs";
import { ingestRecentCodexSessions } from "../core/codex-memory.mjs";
import { executeSlashCommand } from "../core/commands.mjs";
import { discoverCapabilities } from "../core/capability-discovery.mjs";
import { verifyIntegratedCodexRelease } from "../core/codex-release.mjs";
import { inspectSemanticPackages } from "../core/semantic-router.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(fs.readFileSync(path.join(root, "harness.config.json"), "utf8"));
const command = process.argv[2] || "scan";
const result =
  command === "memory"
    ? inspectMemory(config)
    : command === "health"
      ? await healthCheck(config)
      : command === "routes"
        ? { routes: config.routes, remoteRoutes: config.remoteRoutes, kernel: createKernel(config).name }
      : command === "codex-release"
        ? await verifyIntegratedCodexRelease({ root })
      : command === "capabilities"
        ? discoverCapabilities({ root })
        : command === "semantic-packages"
          ? inspectSemanticPackages(config, { root })
        : command === "commands"
        ? discoverCommands()
      : command === "ingest-codex"
        ? ingestRecentCodexSessions(config, { root, limit: Number(process.argv[3] || 10) })
        : command === "slash"
          ? executeSlashCommand(config, process.argv.slice(3).join(" "), { root })
        : marketView(discover(config));
console.log(JSON.stringify(result, null, 2));
