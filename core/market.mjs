export function mergeInventories(inventories) {
  const byKey = new Map();
  for (const inventory of inventories) {
    for (const component of inventory.components || []) {
      const normalized = { ...component, owner: component.owner || inventory.owner || "unknown" };
      const name = normalized.name || normalized.path;
      const key = `${normalized.kind}:${name}`;
      if (!byKey.has(key)) {
        byKey.set(key, {
          ...normalized,
          canonicalId: key,
          owners: [],
          sources: [],
          sourcePaths: [],
          duplicateCount: 0,
        });
      }
      const item = byKey.get(key);
      if (!item.owners.includes(normalized.owner)) item.owners.push(normalized.owner);
      item.sources.push(inventory.id);
      item.sourcePaths.push(normalized.path);
      item.duplicateCount = Math.max(0, item.sources.length - 1);
    }
  }
  return [...byKey.values()];
}

export function marketView(discovery) {
  const merged = mergeInventories(discovery.routes);
  return {
    ...discovery,
    merged,
    canonical: {
      identities: merged.length,
      duplicateGroups: merged.filter((item) => item.duplicateCount > 0).length,
      duplicateItems: merged.reduce((total, item) => total + item.duplicateCount, 0),
    },
  };
}
