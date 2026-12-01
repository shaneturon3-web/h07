import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import zlib from "node:zlib";

const MEMORY_DIR = ".umh-memory";
const SAFE_EXTENSIONS = new Set([".md", ".mdx", ".txt", ".json", ".jsonl"]);
const SKIP_DIRS = new Set(["node_modules", ".git", ".cache", "auth", "credentials", "tokens"]);

function commandJson(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8", timeout: 30_000 });
  if (result.status !== 0) return { available: false, error: (result.stderr || "").trim() };
  try {
    return { available: true, data: JSON.parse(result.stdout) };
  } catch {
    return { available: true, data: (result.stdout || "").trim() };
  }
}

export function inspectMemory(config) {
  const providers = [];
  for (const id of config.memory?.providers || []) {
    if (id === "cce") {
      const cce = commandJson(config.memory?.cce?.command || "cce", ["status", "--json"]);
      providers.push({ id, available: cce.available, evidence: cce.data || cce.error });
    } else if (id === "h07") {
      const memoryPath = memoryRoot(config);
      providers.push({ id, available: fs.existsSync(memoryPath), path: memoryPath });
    }
  }
  return {
    policy: config.memory || {},
    providers,
    unifiedContract: "umh.memory.v1 canonical memory with ECC/CCE provider reconciliation"
  };
}

export function memoryRoot(config, root = process.cwd()) {
  return path.resolve(root, config.memory?.root || MEMORY_DIR);
}

function safeId(value) {
  return String(value).replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-|-$/g, "") || "entry";
}

export function reconcileMemory(config, { root = process.cwd() } = {}) {
  const target = memoryRoot(config, root);
  const entries = [];
  for (const provider of inspectMemory(config).providers) {
    entries.push({
      id: `provider:${provider.id}`,
      kind: "provider",
      title: provider.id,
      content: provider.available ? "available" : "unavailable",
      provenance: { provider: provider.id, path: provider.path || null },
    });
  }
  const source = readProviderMemory(config, { providerRoots: config.memory?.providerRoots || {} });
  return { contract: "umh.memory.v1", generatedAt: new Date().toISOString(), target, entries: [...entries, ...source.entries] };
}

function memoryFiles(directory, output = []) {
  if (!directory || !fs.existsSync(directory)) return output;
  let children;
  try { children = fs.readdirSync(directory, { withFileTypes: true }); } catch { return output; }
  for (const child of children) {
    if (SKIP_DIRS.has(child.name)) continue;
    const file = path.join(directory, child.name);
    if (child.isDirectory()) memoryFiles(file, output);
    else if (child.isFile() && SAFE_EXTENSIONS.has(path.extname(child.name).toLowerCase())) output.push(file);
  }
  return output;
}

export function readProviderMemory(config, { providerRoots = {}, maxBytes = 2_000_000 } = {}) {
  const entries = [];
  for (const provider of config.memory?.providers || []) {
    const root = providerRoots[provider];
    for (const file of memoryFiles(root)) {
      let content;
      try {
        const stat = fs.statSync(file);
        if (stat.size > maxBytes) continue;
        content = fs.readFileSync(file, "utf8");
      } catch { continue; }
      entries.push({ id: `source:${provider}:${path.relative(root, file)}`, kind: "memory", content, provenance: { provider, path: file, sourceRoot: root } });
    }
  }
  return { contract: "umh.memory.v1", generatedAt: new Date().toISOString(), entries };
}

export function writeMemory(config, entry, { root = process.cwd(), actor = "umh" } = {}) {
  if (config.memory?.writePolicy !== "enabled") {
    return { status: "blocked", reason: "memory write policy is not enabled" };
  }
  const target = memoryRoot(config, root);
  fs.mkdirSync(target, { recursive: true });
  const id = safeId(entry.id || entry.title);
  const record = {
    ...entry,
    id,
    contract: "umh.memory.v1",
    actor,
    writtenAt: new Date().toISOString(),
  };
  const file = path.join(target, `${id}.json`);
  const temp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(temp, `${JSON.stringify(record, null, 2)}\n`, { mode: 0o600 });
  fs.renameSync(temp, file);
  const receipt = { status: "written", file, id, contract: record.contract, actor };
  fs.appendFileSync(path.join(target, "receipts.jsonl"), `${JSON.stringify(receipt)}\n`, { mode: 0o600 });
  return receipt;
}

export function searchMemory(config, query = "", { root = process.cwd(), limit = 50 } = {}) {
  const target = memoryRoot(config, root);
  const needle = String(query || "").trim().toLowerCase();
  const results = [];
  for (const file of memoryFiles(target)) {
    try {
      const record = JSON.parse(fs.readFileSync(file, "utf8"));
      const decoded = record.contentEncoding === "gzip+base64" && record.contentGzip
        ? zlib.gunzipSync(Buffer.from(record.contentGzip, "base64")).toString("utf8")
        : "";
      const haystack = `${JSON.stringify(record)}\n${decoded}`.toLowerCase();
      if (!needle || haystack.includes(needle)) results.push({ ...record, file });
    } catch { /* ignore malformed provider files; doctor reports them separately */ }
  }
  return { contract: "umh.memory.v1", owner: "umh", query, total: results.length, results: results.slice(0, Math.max(1, Number(limit) || 50)) };
}

export function memoryOwner(config, { root = process.cwd() } = {}) {
  return {
    owner: "umh",
    contract: "umh.memory.v1",
    policy: { ...config.memory, canonicalRoot: memoryRoot(config, root), writeThrough: true, providers: config.memory?.providers || [] },
    inspect: () => inspectMemory(config),
    reconcile: () => reconcileMemory(config, { root }),
    search: (query, options) => searchMemory(config, query, { root, ...options }),
    write: (entry, options) => writeMemory(config, entry, { root, ...options }),
  };
}
