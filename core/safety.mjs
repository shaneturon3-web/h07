export const SAFETY_CONTRACT = "umh.safety.v1";

export function safetyStatus(config, { sessions = [] } = {}) {
  const permissions = sessions.flatMap((session) => session.permissions || []);
  return { contract: SAFETY_CONTRACT, mutation: { explicitApproval: true, snapshots: true, workspaceContainment: true }, permissions: { requested: permissions.filter((item) => item.status === "requested").length, approved: permissions.filter((item) => item.status === "approved").length, consumed: permissions.filter((item) => item.status === "consumed").length }, secretsExposed: false, writePolicy: config.memory?.writePolicy || "disabled" };
}
