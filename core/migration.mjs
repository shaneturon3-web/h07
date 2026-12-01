export function migrationPlan(config, market) {
  return {
    contract: "umh.migration.v1",
    canonicalCapabilities: market.canonical.identities,
    sourceRoutes: config.routes.map((route) => ({ id: route.id, owner: route.owner, status: "source-of-truth-during-migration", retirement: "pending" })),
    rule: "Retire a source only after its capabilities, memory and credentials have receipts in UMH.",
  };
}
