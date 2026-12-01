import { spawnSync } from "node:child_process";

export function authStatus(config) {
  const integration = config.integrations?.codex || {};
  const command = integration.command || "codex";
  const executable = spawnSync("sh", ["-lc", `command -v ${command}`], { encoding: "utf8" }).status === 0;
  return {
    contract: "umh.auth.v1",
    providers: {
      "codex-integrated": {
        provider: "codex-integrated",
        configured: executable && integration.active === true,
        credentialRef: null,
        source: "codex-integrated-runtime",
      },
    },
    secretsExposed: false,
  };
}

export function authRequest(provider, operation, { exchange } = {}) {
  if (provider !== "codex-integrated") return { status: "blocked", provider, operation, reason: "provider is not part of h07" };
  if (!exchange) return { status: "unavailable", provider, operation, reason: "Codex authentication is owned by its integrated runtime" };
  return exchange({ provider, operation });
}
