import fs from "node:fs";
import path from "node:path";

const ROOTS = ["capabilities", "operations", "providers"];
const SYSTEM_ROOTS = ["state"];

function readContract(file) {
  try { return fs.readFileSync(file, "utf8"); } catch { return ""; }
}

function metadata(contract, rootName, id) {
  const owner = contract.match(/^Owner:\s*`?([^`\n]+)`?/im)?.[1]?.trim()
    || (rootName === "operations" ? "operations" : rootName === "providers" && id === "codex" ? "codex-integrated" : rootName === "providers" ? "provider-router" : "h07");
  const dependencies = contract.match(/^Depends-on:\s*(.*)$/im)?.[1]
    ?.split(",").map(item => item.trim().replace(/^`|`$/g, "")).filter(Boolean) || [];
  return { owner, dependencies };
}

function discoverRoot(root) {
  if (!fs.existsSync(root)) return [];
  const rootName = path.basename(root);
  return fs.readdirSync(root, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => {
      const directory = path.join(root, entry.name);
      const readme = path.join(directory, "README.md");
      const contractPath = path.join(directory, "CONTRACT.md");
      const contractFile = fs.existsSync(contractPath) ? contractPath : readme;
      const contract = readContract(contractFile);
      const parsed = metadata(contract, rootName, entry.name);
      return {
        id: entry.name,
        root,
        path: directory,
        present: true,
        contractFile: fs.existsSync(contractFile) ? contractFile : null,
        owner: parsed.owner,
        dependencies: parsed.dependencies,
        declared: Boolean(contract.trim()),
      };
    });
}

export function discoverCapabilities({ root = process.cwd() } = {}) {
  const capabilities = ROOTS.flatMap(directory => discoverRoot(path.join(root, directory)));
  const available = new Set([
    ...ROOTS,
    ...SYSTEM_ROOTS,
    ...capabilities.map(item => item.id),
  ]);
  for (const item of capabilities) {
    item.missingDependencies = item.dependencies.filter(dependency => !available.has(dependency));
    item.loadable = item.missingDependencies.length === 0;
    item.requiredBy = [];
  }
  const reverseDependencies = {};
  for (const item of capabilities) {
    for (const dependency of item.dependencies) {
      (reverseDependencies[dependency] ||= []).push(item.id);
    }
  }
  for (const item of capabilities) {
    item.requiredBy = reverseDependencies[item.id] || [];
  }
  return {
    contract: "umh.capabilities.v1",
    generatedAt: new Date().toISOString(),
    authority: "filesystem-discovery",
    capabilities,
    reverseDependencies,
    counts: {
      total: capabilities.length,
      declared: capabilities.filter(item => item.declared).length,
      undeclared: capabilities.filter(item => !item.declared).length,
      loadable: capabilities.filter(item => item.loadable).length,
      blocked: capabilities.filter(item => !item.loadable).length,
    },
  };
}
