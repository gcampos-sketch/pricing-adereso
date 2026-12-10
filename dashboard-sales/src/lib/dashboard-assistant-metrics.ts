import {
  assistantDealTypes, assistantFilters, assistantPeriod,
  type AssistantChart, type AssistantDestination, type AssistantMetric, type AssistantScope,
} from './dashboard-assistant';
import { closeMonthKey } from './deal-month-summary';
import { roleOfOwner } from './owner-roles';
import type { DealDTO, PulseReport } from './pulse-types';
import { quotaStats } from './quota-eligibility';
import { stage6AttributionDates, wonByStage6Entry } from './won-result-period';

const monthLabel = new Intl.DateTimeFormat('es-CL', { month: 'short', timeZone: 'UTC' });

type MetricEvidence = { chart: AssistantChart; destination: AssistantDestination };

export function readAssistantMetric(
  report: Pick<PulseReport, 'generatedAt' | 'drilldowns' | 'periods' | 'stageJourneys'>,
  scope: AssistantScope,
  metric: AssistantMetric,
): MetricEvidence | undefined {
  const matches = (deal: DealDTO) =>
    (scope.owner === 'team' || scope.owner === deal.ownerId) &&
    (scope.role === 'all' || scope.role === roleOfOwner(deal.ownerId)) &&
    (scope.dealType === 'all' || deal.segment === assistantDealTypes[scope.dealType]);
  const chartContext = { generatedAt: report.generatedAt, scope: assistantFilters(scope) };

  if (metric === 'open_pipeline') {
    const snapshot = report.drilldowns['team-open'];
    if (!snapshot) return;
    const stages = new Map<string, { label: string; value: number }>();
    for (const deal of new Map(snapshot.deals.filter(matches).map(deal => [deal.id, deal])).values()) {
      const row = stages.get(deal.stageId) ?? { label: deal.stage, value: 0 };
      row.value++;
      stages.set(deal.stageId, row);
    }
    return { destination: 'pipeline', chart: {
      ...chartContext,
      title: 'Pipeline abierto por etapa',
      scope: `Foto del pipeline · ${chartContext.scope}`,
      unit: 'count',
      series: [{ key: 'value', label: 'Negocios abiertos' }],
      points: [...stages.values()].sort((a, b) => a.label.localeCompare(b.label, 'es', { numeric: true })),
    } };
  }

  const byStage6 = metric === 'won_mrr' && scope.dateBasis === 'stage6';
  const quarters = scope.quarter === 'all' ? ['1', '2', '3', '4'] : [scope.quarter];
  const periods = quarters.map(quarter => `${scope.year}-Q${quarter}`)
    .filter(period => report.periods.data[period]);
  if (!periods.length || (byStage6 && !Array.isArray(report.stageJourneys))) return;
  const matchesCoverage = periods.length === quarters.length;
  const dateBasis = byStage6 ? 'Entrada a E6' : 'Fecha de cierre';
  const coverage = matchesCoverage ? assistantPeriod(scope) : periods.map(period => period.replace('-', ' ')).join(', ');
  const buckets = new Map(periods.flatMap(period => {
    const firstMonth = (Number(period.at(-1)) - 1) * 3 + 1;
    return Array.from({ length: 3 }, (_, index) => {
      const month = `${scope.year}-${String(firstMonth + index).padStart(2, '0')}`;
      const label = monthLabel.format(new Date(`${month}-01T00:00:00Z`)).replace('.', '');
      return [month, { label, value: 0, other: 0 }] satisfies [string, { label: string; value: number; other: number }];
    });
  }));
  const won = byStage6
    ? wonByStage6Entry(report.stageJourneys.filter(row => matches(row.deal)), periods)
    : periods.flatMap(period => report.periods.data[period]!.team.wonDeals).filter(matches);
  const dates = byStage6 ? stage6AttributionDates(report.stageJourneys) : undefined;
  const monthFor = (deal: DealDTO) => closeMonthKey(dates ? dates[deal.id] ?? '' : deal.closeDateValue) ?? '';

  if (metric === 'won_mrr') {
    for (const deal of quotaStats(won).eligible) {
      const row = buckets.get(monthFor(deal));
      if (row) row.value += Number.isFinite(deal.amountValue) ? deal.amountValue : 0;
    }
    return { destination: 'comercial', chart: {
      ...chartContext,
      title: 'MRR ganado que suma a la cuota',
      scope: `${coverage} · ${chartContext.scope} · ${dateBasis}`,
      unit: 'USD',
      series: [{ key: 'value', label: 'MRR ganado' }],
      points: [...buckets.values()].map(({ label, value }) => ({ label, value })),
    } };
  }

  const lost = periods.flatMap(period => report.periods.data[period]!.team.lostDeals).filter(matches);
  for (const [key, deals] of [['value', won], ['other', lost]] as const) {
    for (const deal of new Map(deals.map(deal => [deal.id, deal])).values()) {
      const row = buckets.get(monthFor(deal));
      if (row) row[key]++;
    }
  }
  return { destination: 'conversion', chart: {
    ...chartContext,
    title: 'Negocios ganados y perdidos',
    scope: `${coverage} · ${chartContext.scope} · ${dateBasis}`,
    unit: 'count',
    series: [{ key: 'value', label: 'Ganados' }, { key: 'other', label: 'Perdidos' }],
    points: [...buckets.values()],
  } };
}
