export const TOOL_CONTRACT = "umh.tools.v1";
export function toolInventory(config, discovery) {
  const tools = (discovery.components || []).filter(item => ["mcp", "plugin", "command"].includes(item.kind)).map(item => ({ id: `${item.owner}:${item.kind}:${item.name || item.path}`, owner: item.owner, kind: item.kind, path: item.path, status: "discovered" }));
  const byKind = Object.fromEntries(["mcp", "plugin", "command"].map((kind) => [kind, tools.filter((tool) => tool.kind === kind).length]));
  return { contract: TOOL_CONTRACT, transports: config.adapters?.ssh || [], tools, byKind };
}
