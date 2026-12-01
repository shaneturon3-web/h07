export const OBSERVABILITY_CONTRACT = "umh.observability.v1";

export function observabilitySnapshot({ health, sessions = [], jobs = [], deliverables = [] } = {}) {
  const receipts = sessions.flatMap((session) => session.receipts || []);
  const failed = receipts.filter((item) => ["failed", "blocked", "timeout"].includes(item.status));
  return { contract: OBSERVABILITY_CONTRACT, generatedAt: new Date().toISOString(), health, counts: { sessions: sessions.length, jobs: jobs.length, deliverables: deliverables.length, receipts: receipts.length, failed: failed.length }, latest: receipts.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 20) };
}
