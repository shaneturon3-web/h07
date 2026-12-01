#!/usr/bin/env node
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const codex = path.join(root, "codex", "bin", "codex");
const home = path.join(root, "state", "codex-home");

const args = ["app-server", "--stdio", ...process.argv.slice(2)];
const child = spawn(codex, args, {
  cwd: root,
  env: { ...process.env, CODEX_HOME: home },
  stdio: ["pipe", "pipe", "inherit"],
});

process.stdin.pipe(child.stdin);
child.stdout.pipe(process.stdout);
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
child.on("error", (error) => { console.error(error.message); process.exit(1); });
