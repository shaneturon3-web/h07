#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRuntime } from "../core/runtime.mjs";

export const HEADLESS_RUN_CONTRACT = "harness.headless-run.v1";

// Headless execution uses Core only: no UI, no Desktop and no donor runtime.
export async function runHeadless(task, { config = {}, adapters = {}, spawnImpl, root = process.cwd() } = {}) {
  if (!task || typeof task.prompt !== "string" || !task.prompt.trim()) throw new TypeError("prompt is required");
  const runtime = createRuntime(config, { adapters, root, ...(spawnImpl ? { spawnImpl } : {}) });
  const plan = runtime.plan(task, { merged: [] });
  const output = task.execute === true && plan.status === "planned" ? await runtime.execute(plan) : plan;
  return { ...output, contract: HEADLESS_RUN_CONTRACT, runtimeContract: output.contract };
}

export function parseHeadlessArgs(argv) {
  const valueAfter = (flag) => { const index = argv.indexOf(flag); return index > -1 ? argv[index + 1] : undefined; };
  const valued = new Set(["--owner", "--model"]);
  const prompt = argv.filter((item, index) => !item.startsWith("--") && !valued.has(argv[index - 1])).join(" ").trim();
  return { prompt, owner: valueAfter("--owner"), model: valueAfter("--model"), execute: argv.includes("--execute"), help: argv.includes("--help") };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { prompt, owner, model, execute, help } = parseHeadlessArgs(process.argv.slice(2));
  if (!prompt || help) {
    console.log("Usage: node headless/run.mjs \"<prompt>\" [--owner <id>] [--model <id>] [--execute]");
    process.exit(prompt ? 0 : 1);
  }
  const task = { prompt, owner, model, execute };
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const config = JSON.parse(fs.readFileSync(path.join(root, "harness.config.json"), "utf8"));
  const result = await runHeadless(task, { config, root });
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.status === "planned" || result.status === "completed" ? 0 : 1);
}
