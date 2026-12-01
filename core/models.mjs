export const MODEL_CONTRACT = "umh.models.v1";

export function listModels() {
  return {
    contract: MODEL_CONTRACT,
    status: "delegated",
    owner: "codex-integrated",
    models: [],
    reason: "The integrated Codex runtime owns its authenticated model selection; h07 does not synthesize a second provider selector.",
  };
}
