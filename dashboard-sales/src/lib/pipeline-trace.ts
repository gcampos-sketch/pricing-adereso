import type { FlowNode, PipelineDeal, layoutPipelineFlow } from './pipeline-analysis';

export type PipelineTraceAnchor = {
  key: string; label: string; ids: ReadonlySet<string>; depth?: number; column?: string;
  historicalMatch?: (deal: PipelineDeal) => boolean;
};
type Anchor = PipelineTraceAnchor;
type Path = Anchor[];
export type PipelineTrace = Path[];

function follows(path: Path, id: string) {
  return path.every(anchor => anchor.ids.has(id));
}

export function selectPipelineTrace(paths: PipelineTrace, anchor: Anchor, addPath: boolean): PipelineTrace {
  const current = paths.at(-1);
  if (!current || addPath) return [...paths, [anchor]];
  const previous = paths.slice(0, -1);
  if (current.some(point => point.key === anchor.key)) {
    const remaining = current.filter(point => point.key !== anchor.key);
    return remaining.length ? [...previous, remaining] : previous;
  }
  const rest = anchor.column === undefined ? current : current.filter(point => point.column !== anchor.column);
  return [...previous, [...rest, anchor]];
}

export function togglePipelineTraceNode(paths: PipelineTrace, anchor: PipelineTraceAnchor, addPath: boolean): PipelineTrace {
  return selectPipelineTrace(paths, anchor, addPath);
}

export function pipelineTraceIds(paths: PipelineTrace, depth = Infinity) {
  const ids = new Set<string>();
  for (const path of paths) {
    if ((path[0]?.depth ?? 0) > depth) continue;
    for (const id of path[0]?.ids ?? []) {
      if (follows(path, id)) ids.add(id);
    }
  }
  return ids;
}

export function layoutPipelineTrace<Deal extends { id: string }>(
  graph: ReturnType<typeof layoutPipelineFlow<Deal>>, ids: ReadonlySet<string> | ((depth: number) => ReadonlySet<string>), fromDepth = 0,
) {
  const counts = new Map<FlowNode<Deal>, number>();
  const incoming = new Map<FlowNode<Deal>, number>();
  const outgoing = new Map<FlowNode<Deal>, number>();
  const memberships = graph.columns.map((_, depth) => typeof ids === 'function' ? ids(depth) : ids);
  for (const [relativeDepth, { nodes }] of graph.columns.slice(fromDepth).entries()) {
    const selected = memberships[fromDepth + relativeDepth]!;
    for (const node of nodes) {
      const count = node.members.filter(deal => selected.has(deal.id)).length;
      const top = node.y + node.height * (1 - count / Math.max(1, node.members.length)) / 2;
      counts.set(node, count);
      incoming.set(node, top);
      outgoing.set(node, top);
    }
  }
  const links = graph.links.flatMap(link => {
    if (link.depth < fromDepth) return [];
    const members = link.members.filter(deal => memberships[link.depth]!.has(deal.id));
    if (!members.length) return [];
    const width = link.width * members.length / link.members.length;
    const y1 = outgoing.get(link.source)!;
    const y2 = incoming.get(link.target)!;
    outgoing.set(link.source, y1 + width);
    incoming.set(link.target, y2 + width);
    return [{ ...link, matched: members, width, y1, y2 }];
  });
  return { counts, links };
}

/** Follow only directed transitions that contain the same record as the path so far. */
export function traceStageJourneys<Stage extends string, Row>(
  orderedStages: readonly Stage[], flows: readonly { id: string; from: Stage; to: string; deals: Row[] }[],
  start: Stage, seeds: readonly Row[], idOf: (row: Row) => string,
) {
  const seedIds = new Set(seeds.map(idOf));
  const stages = new Map<string, Set<string>>([[start, new Set(seedIds)]]);
  const byOrigin = new Map<Stage, typeof flows[number][]>();
  const links = new Map<string, Row[]>();
  for (const flow of flows) {
    const outgoing = byOrigin.get(flow.from) ?? [];
    outgoing.push(flow);
    byOrigin.set(flow.from, outgoing);
  }
  for (const stage of orderedStages) {
    const reached = stages.get(stage);
    if (!reached?.size) continue;
    for (const flow of byOrigin.get(stage) ?? []) {
      const matched = flow.deals.filter(row => reached.has(idOf(row)));
      if (!matched.length) continue;
      links.set(flow.id, matched);
      const target = stages.get(flow.to) ?? new Set<string>();
      matched.forEach(row => target.add(idOf(row)));
      stages.set(flow.to, target);
    }
  }
  // Walk upstream separately so a sibling branch can never inherit the selection.
  for (const stage of orderedStages.slice(0, orderedStages.indexOf(start)).reverse()) {
    for (const flow of byOrigin.get(stage) ?? []) {
      const target = stages.get(flow.to);
      if (!target || links.has(flow.id)) continue;
      const matched = flow.deals.filter(row => target.has(idOf(row)) && seedIds.has(idOf(row)));
      if (!matched.length) continue;
      links.set(flow.id, matched);
      const origin = stages.get(flow.from) ?? new Set<string>();
      matched.forEach(row => origin.add(idOf(row)));
      stages.set(flow.from, origin);
    }
  }
  return { stages, links };
}

/** Each column contributes at most one condition. Never broaden an empty intersection. */
export function toggleProfilePoint<T extends { column: string; key: string }>(points: T[], point: T): T[] {
  const rest = points.filter(item => item.column !== point.column);
  return points.some(item => item.column === point.column && item.key === point.key) ? rest : [...rest, point];
}

export function profileRouteMembers<D extends { id: string }>(nodes: { members: D[] }[]): D[] {
  const [first, ...others] = nodes;
  if (!first) return [];
  const filters = others.map(node => new Set(node.members.map(row => row.id)));
  return first.members.filter(row => filters.every(ids => ids.has(row.id)));
}
