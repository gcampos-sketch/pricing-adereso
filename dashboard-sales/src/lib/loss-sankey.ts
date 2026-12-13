import { axisLabel, type Axis } from './diio-use-cases';
import type { InsightDeal } from './insights-types';
import { roleOfOwner } from './owner-roles';
import { lossActivityBucket, lossActivityFor, type LossActivityChannel, type LossActivityEvidence } from './loss-sankey-activity';
import { arrangeSankeyColumns } from './sankey-column-order';

export type LossSankeyGrouping = 'owner' | 'cases' | 'team' | 'activity';

export type LossSankeyColumn = 'owner' | 'cases' | 'stage' | 'reason' | 'activity';
export type LossSankeyNode = { key: string; name: string; kind: LossSankeyColumn; deals: InsightDeal[]; amount: number };
export type LossSankeyLink = { key: string; source: number; target: number; value: number; deals: InsightDeal[]; amount: number };

const caseColumns = ['cases', 'stage', 'reason'] as const;
const commercialColumns = ['owner', 'stage', 'reason'] as const;
const activityColumns = ['reason', 'stage', 'activity'] as const;
export function lossSankeyColumns(grouping: LossSankeyGrouping): readonly LossSankeyColumn[] {
  if (grouping === 'cases') return caseColumns;
  return grouping === 'activity' ? activityColumns : commercialColumns;
}

/** Each lost deal occurs once per column and once per adjacent connection. Width is deal count, including $0 deals. */
export function buildLossSankey(input: InsightDeal[], grouping: LossSankeyGrouping = 'owner',
  activity?: { evidence: Readonly<Record<string, LossActivityEvidence>> | undefined; channel: LossActivityChannel },
  order?: readonly LossSankeyColumn[], diioAxis: Axis = 'cases',
) {
  const columns = arrangeSankeyColumns(lossSankeyColumns(grouping), order);
  const deals = [...new Map(input.filter(deal => deal.status === 'lost').map(deal => [deal.id, deal])).values()];
  const nodes: LossSankeyNode[] = [];
  const indices = new Map<string, number>();
  const paths = deals.map(deal => {
    const team = roleOfOwner(deal.ownerId);
    const first = grouping === 'team' ? { id: team ?? 'unknown', name: team ?? 'Sin equipo' } :
      { id: deal.ownerId || deal.owner || 'unknown', name: deal.owner || 'Sin comercial' };
    const reason = { kind: 'reason' as const, id: deal.lostReason || 'unknown', name: deal.lostReason || 'Sin motivo listado' };
    if (grouping === 'activity') {
      const row = lossActivityFor(deal, activity?.evidence);
      const stage = row?.previousStage ?? 'Etapa sin verificar';
      const volume = lossActivityBucket(row, activity?.channel ?? 'all');
      return { deal, parts: [
        reason,
        { kind: 'stage' as const, id: stage, name: stage },
        { kind: 'activity' as const, id: volume, name: volume },
      ] };
    }
    const group = grouping === 'cases' ? axisLabel(deal, diioAxis) : '';
    const parts = [
      grouping === 'cases' ? { kind: 'cases' as const, id: group, name: group } : { kind: 'owner' as const, ...first },
      { kind: 'stage' as const, id: deal.lostStage || 'unknown', name: deal.lostStage || 'Sin recorrido' },
      reason,
    ];
    return { deal, parts };
  });
  for (const kind of columns) {
    const buckets = new Map<string, LossSankeyNode>();
    for (const { deal, parts } of paths) {
      const part = parts.find(part => part.kind === kind)!;
      const key = `${kind}:${part.id}`;
      const node = buckets.get(key) ?? { key, kind, name: part.name, deals: [], amount: 0 };
      node.deals.push(deal); node.amount += deal.amountValue;
      buckets.set(key, node);
    }
    for (const node of [...buckets.values()].sort((a, b) => b.deals.length - a.deals.length || a.name.localeCompare(b.name))) {
      indices.set(node.key, nodes.length); nodes.push(node);
    }
  }
  const buckets = new Map<string, LossSankeyLink>();
  for (const { deal, parts } of paths) {
    for (let i = 0; i < columns.length - 1; i++) {
      const sourcePart = parts.find(part => part.kind === columns[i])!;
      const targetPart = parts.find(part => part.kind === columns[i + 1])!;
      const source = indices.get(`${sourcePart.kind}:${sourcePart.id}`)!;
      const target = indices.get(`${targetPart.kind}:${targetPart.id}`)!;
      const key = `${source}:${target}`;
      const link = buckets.get(key) ?? { key, source, target, value: 0, deals: [], amount: 0 };
      link.deals.push(deal); link.value++; link.amount += deal.amountValue;
      buckets.set(key, link);
    }
  }
  return { nodes, links: [...buckets.values()], deals };
}
