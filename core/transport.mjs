import { spawn } from "node:child_process";

export const TRANSPORT_CONTRACT = "umh.transport.v1";

export function transportInventory(config) {
  const routes = (config.remoteRoutes || []).map((route) => ({ id: route.id, transport: route.transport || (route.url?.startsWith("ws") ? "websocket" : route.host ? "ssh" : "http"), status: "configured", target: route.url || route.host || null }));
  return { contract: TRANSPORT_CONTRACT, routes, available: routes.length > 0 };
}

function withTimeout(promise, timeoutMs) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`timeout after ${timeoutMs}ms`)), timeoutMs)),
  ]);
}

export async function httpRequest(route, payload, { timeoutMs = 5000, fetchImpl = fetch } = {}) {
  const response = await withTimeout(fetchImpl(route.url, {
    method: "POST",
    headers: { "content-type": "application/json", ...(route.headers || {}) },
    body: JSON.stringify(payload),
  }), timeoutMs);
  const text = await response.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text; }
  return { transport: "http", url: route.url, status: response.status, ok: response.ok, body };
}

export function sshExec(route, command, { timeoutMs = 10_000, spawnImpl = spawn } = {}) {
  return new Promise((resolve) => {
    const hostKeyOptions = route.knownHosts
      ? ["-o", `UserKnownHostsFile=${route.knownHosts}`, "-o", "StrictHostKeyChecking=yes"]
      : [];
    const args = [...(route.options || []), ...hostKeyOptions, `${route.user ? `${route.user}@` : ""}${route.host}`, command];
    const child = spawnImpl("ssh", args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = ""; let stderr = ""; let done = false;
    const finish = (result) => { if (!done) { done = true; resolve({ transport: "ssh", ...result }); } };
    const timer = setTimeout(() => { child.kill(); finish({ ok: false, status: "timeout", command }); }, timeoutMs);
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", (error) => { clearTimeout(timer); finish({ ok: false, status: "error", command, error: error.message }); });
    child.on("close", (code) => { clearTimeout(timer); finish({ ok: code === 0, status: code === 0 ? "completed" : "failed", code, command, stdout, stderr }); });
  });
}

export async function websocketRequest(route, payload, { timeoutMs = 5000, WebSocketImpl = globalThis.WebSocket } = {}) {
  if (!WebSocketImpl) return { transport: "websocket", ok: false, status: "unsupported", reason: "WebSocket unavailable" };
  return withTimeout(new Promise((resolve) => {
    const socket = new WebSocketImpl(route.url);
    socket.onopen = () => socket.send(JSON.stringify(payload));
    socket.onmessage = (event) => { socket.close(); resolve({ transport: "websocket", ok: true, status: "completed", body: event.data }); };
    socket.onerror = () => resolve({ transport: "websocket", ok: false, status: "error" });
  }), timeoutMs).catch((error) => ({ transport: "websocket", ok: false, status: "timeout", reason: error.message }));
}
