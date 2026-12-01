import fs from "node:fs";
import path from "node:path";

export const AGENT_CONTEXT_CONTRACT = "umh.agent-context.v1";
const LAYERS = ["bootstrap", "identity", "kultur", "rules", "protocols", "dreams", "memory"];
const MODES = ["biographical", "session", "stateless"];
const read = (file) => { try { return fs.readFileSync(file, "utf8"); } catch { return null; } };

export function resolveAgentContext(root, agent = {}, options = {}) {
  const mode = agent.memoryMode || (agent.biographicalMemory ? "biographical" : "session");
  if (!MODES.includes(mode)) throw new Error(`unsupported memory mode: ${mode}`);
  const names = options.files || { bootstrap: ["BOOTSTRAP.md"], identity: ["IDENTITY.md", "SOUL.md"],
    kultur: ["KULTUR.md", "CULTURE.md"], rules: ["RULES.md", "AGENTS.md"],
    protocols: ["PROTOCOLS.md", "COMMUNICATION.md"], dreams: ["DREAMS.md", "GOALS.md"] };
  const entries = [];
  for (const layer of LAYERS.slice(0, -1)) for (const name of names[layer] || []) {
    const file = path.join(root, name), available = read(file) !== null;
    if (available || (layer === "bootstrap" && agent.bootstrap !== false))
      entries.push({ id: name, layer, path: file, available, required: layer === "bootstrap" && agent.bootstrap !== false });
  }
  const requiredProtocols = (agent.requiredProtocols || []).map((id) => ({
    id, available: entries.some((entry) => entry.layer === "protocols" && entry.id === id), required: true,
  }));
  const missingRequired = [...entries.filter((entry) => entry.required && !entry.available).map((entry) => entry.id),
    ...requiredProtocols.filter((item) => !item.available).map((item) => item.id)];
  return { contract: AGENT_CONTEXT_CONTRACT, agent: { id: agent.id || "default", memoryMode: mode },
    order: LAYERS, entries, requiredProtocols, missingRequired: [...new Set(missingRequired)],
    ready: missingRequired.length === 0,
    memory: { mode, injectBiographical: mode === "biographical", writePolicy: mode === "stateless" ? "disabled" : "explicit" } };
}

export function composeAgentContext(root, agent = {}, options = {}) {
  const resolved = resolveAgentContext(root, agent, options);
  if (!resolved.ready && options.strict) throw new Error(`agent context is missing: ${resolved.missingRequired.join(", ")}`);
  const text = resolved.entries.flatMap((entry) => {
    const content = read(entry.path);
    return content ? [`<!-- umh:${entry.layer}:${entry.id} -->\n${content.trim()}`] : [];
  }).join("\n\n");
  return { ...resolved, text };
}
