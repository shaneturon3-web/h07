import fs from "node:fs";
import path from "node:path";

export function mutationPlan(action, target, { owner = "umh", reason = "" } = {}) {
  return { contract: "umh.mutation.v1", action, target, owner, reason, requiresApproval: true, status: "planned" };
}

export function applyMutation(plan, { approved = false, root = process.cwd() } = {}) {
  if (!approved) return { ...plan, status: "blocked", reason: "explicit approval required" };
  const receiptDir = path.join(root, ".umh-receipts");
  fs.mkdirSync(receiptDir, { recursive: true });
  const snapshotDir = path.join(receiptDir, "snapshots");
  fs.mkdirSync(snapshotDir, { recursive: true });
  let snapshot = null;
  if (plan.action === "create-file" && plan.target?.path) {
    const target = path.resolve(root, plan.target.path);
    if (!target.startsWith(path.resolve(root) + path.sep)) return { ...plan, status: "blocked", reason: "target escapes workspace" };
    fs.mkdirSync(path.dirname(target), { recursive: true });
    if (fs.existsSync(target)) {
      snapshot = path.join(snapshotDir, `${Date.now()}-${path.basename(target)}.bak`);
      fs.copyFileSync(target, snapshot);
    }
    fs.writeFileSync(target, plan.target.content || "", { mode: 0o600 });
  } else if (plan.action === "remove-file" && plan.target?.path) {
    const target = path.resolve(root, plan.target.path);
    if (!target.startsWith(path.resolve(root) + path.sep)) return { ...plan, status: "blocked", reason: "target escapes workspace" };
    if (fs.existsSync(target)) { snapshot = path.join(snapshotDir, `${Date.now()}-${path.basename(target)}.bak`); fs.copyFileSync(target, snapshot); fs.rmSync(target); }
  } else if (!["install", "remove"].includes(plan.action)) {
    return { ...plan, status: "blocked", reason: `unsupported mutation action: ${plan.action}` };
  }
  const receipt = { ...plan, status: "applied", appliedAt: new Date().toISOString(), snapshot };
  const file = path.join(receiptDir, `${Date.now()}-${plan.action}.json`);
  fs.writeFileSync(file, `${JSON.stringify(receipt, null, 2)}\n`, { mode: 0o600 });
  return { ...receipt, receipt: file };
}
