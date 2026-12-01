export const AGENT_CONTRACT = "umh.agents.v1";
export function agentInventory(config, discovery) {
  const agents = (discovery.components || []).filter(item => item.kind === "agent").map(item => ({ id: `${item.owner}:${item.name || item.path}`, owner: item.owner, path: item.path, status: "discovered" }));
  const adapters = config.adapters?.api || [];
  const presets = adapters.map((owner) => ({ id: `${owner}-default`, owner, title: `${owner} default`, status: "available" }));
  const teams = (config.teams || []).map((team) => ({ id: team.id, title: team.title || team.id, owners: team.owners || [], status: "configured" }));
  return { contract: AGENT_CONTRACT, adapters, agents, presets, teams };
}
