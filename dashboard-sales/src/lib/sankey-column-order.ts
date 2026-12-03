export function arrangeSankeyColumns<Key extends string>(available: readonly Key[], saved: unknown): Key[] {
  if (!Array.isArray(saved)) return [...available];
  const valid = new Set(available);
  const ordered = new Set<Key>();
  for (const key of saved) if (valid.has(key)) ordered.add(key);
  for (const key of available) ordered.add(key);
  return [...ordered];
}

export function moveSankeyColumn<Key>(order: readonly Key[], from: Key, to: Key): Key[] {
  const origin = order.indexOf(from);
  const destination = order.indexOf(to);
  if (origin < 0 || destination < 0 || origin === destination) return [...order];
  const next = [...order];
  next.splice(origin, 1);
  next.splice(destination, 0, from);
  return next;
}
