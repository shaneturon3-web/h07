import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

function executable(command) {
  if (!command) return false;
  if (command.startsWith("/")) return fs.existsSync(command);
  return process.env.PATH.split(path.delimiter).some((dir) => fs.existsSync(path.join(dir, command)));
}

function localCheck(server) {
  const command = Array.isArray(server.command) ? server.command[0] : server.command;
  if (!command) return { status: "unknown", reason: "missing command" };
  return executable(command)
    ? { status: "available", transport: "stdio", command }
    : { status: "unavailable", transport: "stdio", command, reason: "executable not found" };
}

async function httpCheck(server, timeoutMs) {
  try {
    const response = await fetch(server.url, { method: "HEAD", signal: AbortSignal.timeout(timeoutMs) });
    if (response.ok || response.status === 405) return { status: "available", transport: "http", url: server.url, httpStatus: response.status, reachable: true };
    if ([401, 403].includes(response.status)) return { status: "auth_required", transport: "http", url: server.url, httpStatus: response.status, reachable: true };
    return { status: "unavailable", transport: "http", url: server.url, httpStatus: response.status, reachable: true };
  } catch (error) {
    return { status: "unavailable", transport: "http", url: server.url, reason: error.message };
  }
}

export async function checkMcpServer(server, { timeoutMs = 1500 } = {}) {
  if (server.enabled === false || server.disabled === true) return { status: "disabled" };
  if (server.url) return httpCheck(server, timeoutMs);
  return localCheck(server);
}

export async function healthCheck(config, { timeoutMs = 1500 } = {}) {
  const results = [];
  for (const route of [...(config.routes || []), ...(config.remoteRoutes || [])]) {
    if (!fs.existsSync(route.path)) continue;
    const manifests = [];
    const pending = [route.path];
    while (pending.length) {
      const current = pending.pop();
      for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
        if (["node_modules", ".git", ".venv", "__pycache__"].includes(entry.name)) continue;
        const full = path.join(current, entry.name);
        if (entry.isDirectory()) pending.push(full);
        else if (entry.isFile() && [".mcp.json", "mcp.json"].includes(entry.name)) manifests.push(full);
      }
    }
    for (const manifest of manifests) {
      // Cached marketplaces and plugin catalogs are inventory, not active runtime routes.
      if (manifest.includes("/.tmp/") || manifest.includes("/plugins/cache/")) continue;
      let data;
      try { data = JSON.parse(fs.readFileSync(manifest, "utf8")); } catch { continue; }
      for (const [name, server] of Object.entries(data.mcpServers || {})) {
        results.push({ route: route.id, name, manifest, ...(await checkMcpServer(server, { timeoutMs })) });
      }
    }
  }
  return {
    generatedAt: new Date().toISOString(),
    total: results.length,
    available: results.filter((x) => x.status === "available").length,
    authRequired: results.filter((x) => x.status === "auth_required").length,
    degraded: results.filter((x) => x.status === "degraded").length,
    unavailable: results.filter((x) => x.status === "unavailable").length,
    servers: results,
  };
}

export function watchRefresh(config, onRefresh, { debounceMs = 100 } = {}) {
  const watched = new Map();
  let timer;
  const refresh = () => {
    clearTimeout(timer);
    timer = setTimeout(() => onRefresh(), debounceMs);
  };
  for (const route of [...(config.routes || []), ...(config.remoteRoutes || [])]) {
    if (!fs.existsSync(route.path)) continue;
    try {
      const watcher = fs.watch(route.path, { recursive: true }, refresh);
      watched.set(route.id, watcher);
    } catch {
      // Recursive watch is not supported on every platform/filesystem.
    }
  }
  return () => { clearTimeout(timer); for (const watcher of watched.values()) watcher.close(); };
}
