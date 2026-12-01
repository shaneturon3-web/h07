#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createUiServer } from "../ui/server.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(fs.readFileSync(path.join(root, "harness.config.json"), "utf8"));
const port = Number(process.env.PORT || process.argv[2] || 11337);
const host = process.env.HOST || "127.0.0.1";
createUiServer(config, { root }).listen(port, host, () => console.log(`UMH UI listening on http://${host}:${port}`));
