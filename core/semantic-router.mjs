import fs from "node:fs";
import path from "node:path";

export const SEMANTIC_ROUTER_CONTRACT = "h07.semantic-router.v1";

const PACKAGES = [
  { id: "cce", capability: "cce", command: (config) => config.memory?.cce?.command || null },
  { id: "ecc", capability: "semantic-router/packages/ecc", command: () => null },
  {
    id: "rea",
    capability: "semantic-router/packages/rea",
    command: () => "./capabilities/semantic-router/packages/rea/node_modules/.bin/rea",
  },
];

function exists(root, relative) {
  return fs.existsSync(path.join(root, "capabilities", relative));
}

function executable(root, command) {
  if (!command?.startsWith(".")) return false;
  try { return fs.statSync(path.resolve(root, command)).isFile(); } catch { return false; }
}

export function inspectSemanticPackages(config, { root = process.cwd() } = {}) {
  const packages = PACKAGES.map((item) => {
    const command = item.command(config);
    const declared = exists(root, item.capability);
    const runtime = executable(root, command);
    if (item.id === "cce") return {
      id: item.id,
      declared,
      runtime,
      status: declared && runtime ? "available" : "blocked",
      reason: declared && runtime ? null : "CCE capability or local executable is missing",
    };
    return {
      id: item.id,
      declared,
      runtime,
      status: declared && runtime ? "available" : "blocked",
      reason: declared && runtime ? null : "runtime has not been recovered and promoted",
    };
  });
  return {
    contract: SEMANTIC_ROUTER_CONTRACT,
    authority: "filesystem-and-runtime-discovery",
    packages,
    available: packages.filter((item) => item.status === "available").map((item) => item.id),
    blocked: packages.filter((item) => item.status === "blocked").map((item) => item.id),
  };
}
