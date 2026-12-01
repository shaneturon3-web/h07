export const COMPUTER_USE_CONTRACT = "umh.computer-use.v1";
export function computerUseInventory(config) {
  const adapters = (config.adapters?.computerUse || []).map((id) => ({ id, owner: "computer-use", status: "configured", contract: COMPUTER_USE_CONTRACT }));
  return { contract: COMPUTER_USE_CONTRACT, adapters, available: adapters.length > 0 };
}
export async function dispatchComputerUse(request, { inventory, dispatch } = {}) {
  const adapter = inventory?.adapters?.find((item) => item.id === request.adapter) || inventory?.adapters?.[0];
  if (!adapter) return { contract: COMPUTER_USE_CONTRACT, status: "blocked", reason: "no computer-use adapter is configured" };
  if (typeof dispatch !== "function") return { contract: COMPUTER_USE_CONTRACT, status: "planned", adapter: adapter.id, action: request.action, owner: "computer-use" };
  try { return { contract: COMPUTER_USE_CONTRACT, status: "completed", adapter: adapter.id, owner: "computer-use", result: await dispatch({ adapter: adapter.id, action: request.action, input: request.input || {} }) }; }
  catch (error) { return { contract: COMPUTER_USE_CONTRACT, status: "failed", adapter: adapter.id, owner: "computer-use", error: error.message }; }
}
