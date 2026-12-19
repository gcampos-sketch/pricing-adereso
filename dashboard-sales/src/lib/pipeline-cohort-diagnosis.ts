import { commercialCreationSourceGroup } from './loss-creation-source';
import { hasStage, meetingBooked, meetingHeld, type PipelineDeal } from './pipeline-analysis';
import { pipelineClosedStatus } from './pipeline-cohorts';

const percent = new Intl.NumberFormat('es-CL', { style: 'percent', maximumFractionDigits: 0 });
const shortRate = (part: number, total: number) => total ? percent.format(part / total) : '—';

const closedStats = (deals: PipelineDeal[]) => {
  const priced = deals.filter(deal => deal.hasPositiveAmount);
  const won = priced.filter(deal => pipelineClosedStatus(deal) === 'won').length;
  const lost = priced.filter(deal => pipelineClosedStatus(deal) === 'lost').length;
  return { won, lost, total: won + lost };
};

function strongestIndustry(deals: PipelineDeal[]) {
  const groups = new Map<string, PipelineDeal[]>();
  for (const deal of deals) {
    if (deal.industry === 'Sin industria') continue;
    const rows = groups.get(deal.industry) ?? [];
    rows.push(deal);
    groups.set(deal.industry, rows);
  }
  const total = closedStats([...groups.values()].flat());
  return [...groups].flatMap(([industry, rows]) => {
    const sample = closedStats(rows);
    const rest = { won: total.won - sample.won, total: total.total - sample.total };
    if (sample.total < 6 || rest.total < 6) return [];
    const gap = sample.won / sample.total - rest.won / rest.total;
    return gap >= .2 ? [{ industry, sample, rest, gap }] : [];
  }).sort((a, b) => b.gap - a.gap || b.sample.total - a.sample.total)[0];
}

const budgetReason = 'Presupuesto (No hay capacidad de pago)';

function fitSummary(deals: PipelineDeal[]) {
  const unique = [...new Map(deals.map(deal => [deal.id, deal])).values()];
  const scores = unique.flatMap(({ icpScore }) => typeof icpScore === 'number' && Number.isFinite(icpScore) && icpScore >= 0 && icpScore <= 100 ? [icpScore] : []).sort((a, b) => a - b);
  const middle = Math.floor(scores.length / 2);
  const median = scores.length ? (scores.length % 2 ? scores[middle]! : (scores[middle - 1]! + scores[middle]!) / 2) : null;
  return { deals: unique, evaluated: scores.length, median };
}

export function diagnosePipelineCohort(deals: PipelineDeal[], earlierVolumes: number[], age: number | null) {
  const acquisition = deals.filter(deal => deal.motion !== 'Sin clasificar' && !commercialCreationSourceGroup(deal.source));
  const booked = acquisition.filter(meetingBooked);
  const held = booked.filter(meetingHeld);
  const closed = closedStats(deals);
  const losses = deals.filter(deal => pipelineClosedStatus(deal) === 'lost');
  const development = deals.filter(deal => hasStage(deal, '1086544542') || hasStage(deal, '1372234925'));
  const developmentLoss = development.filter(deal => deal.stage === '1372234925');
  const benchmark = earlierVolumes.length >= 3 ? earlierVolumes.reduce((sum, count) => sum + count, 0) / earlierVolumes.length : null;
  const recent = age !== null && age < 14;
  const findings: { label: string; text: string }[] = [];

  if (benchmark !== null && benchmark >= 4 && deals.length < .8 * benchmark) {
    findings.push({ label: 'Captación', text: `${deals.length} deals creados frente a ${benchmark.toLocaleString('es-CL', { maximumFractionDigits: 1 })} de promedio en ${earlierVolumes.length} períodos comparables. Revisa qué fuente perdió volumen.` });
  }

  if (!recent && booked.length >= 5 && held.length / booked.length < .7) {
    findings.push({ label: 'Reuniones', text: `${held.length} de ${booked.length} deals agendados registran reunión concretada. Revisa confirmaciones y registro en HubSpot.` });
  } else if (!recent && acquisition.length >= 8 && booked.length / acquisition.length < .5) {
    findings.push({ label: 'Agendamiento', text: `${booked.length} de ${acquisition.length} deals de captación registran agenda. Revisa el paso de contacto a reunión y la cobertura del registro.` });
  }

  const reasons = new Map<string, number>();
  for (const loss of losses) for (const reason of loss.lossReasons ?? []) reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
  const topReason = [...reasons].sort(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b, 'es'))[0];
  if (!recent && developmentLoss.length >= 2 && developmentLoss.length / development.length >= .2) {
    findings.push({ label: 'Desarrollo', text: `${developmentLoss.length} de ${development.length} deals con registro de desarrollo figuran perdidos ahí. Valida alcance y esfuerzo técnico antes del traspaso.` });
  } else if (!recent && topReason && topReason[1] >= 2) {
    findings.push({ label: 'Pérdidas', text: `«${topReason[0]}» aparece en ${topReason[1]} de ${losses.length} deals perdidos. Revisa esos casos para detectar el patrón.` });
  } else if (!recent && closed.total >= 5 && closed.won / closed.total < .4) {
    findings.push({ label: 'Cierre', text: `${closed.won} de ${closed.total} cierres están ganados. Revisa los perdidos para detectar dónde se cae la negociación.` });
  }

  const high = closedStats(deals.filter(deal => deal.icpFit === 'alto'));
  const lower = closedStats(deals.filter(deal => deal.icpFit === 'medio' || deal.icpFit === 'bajo'));
  if (!recent && high.total >= 5 && lower.total >= 5 && high.won / high.total - lower.won / lower.total >= .15) {
    findings.push({ label: 'ICP', text: `El ICP alto actual ganó ${high.won} de ${high.total} cierres, frente a ${lower.won} de ${lower.total} en medio o bajo. Prioriza probar ese perfil.` });
  } else if (!recent) {
    const industry = strongestIndustry(deals);
    if (industry) {
      const { industry: label, sample, rest } = industry;
      findings.push({ label: 'Mejor conversión observada', text: `${label} ganó ${sample.won} de ${sample.total} cierres frente a ${rest.won} de ${rest.total} en las otras industrias registradas. Prueba concentrar ahí una parte de la captación.` });
    }
  }
  if (!recent && losses.length >= 5 && !findings.some(finding => finding.label === 'ICP')) {
    const validated = losses.filter(deal => deal.icpFit === 'alto' || deal.icpFit === 'medio' || deal.icpFit === 'bajo').length;
    if (validated / losses.length < .6) {
      findings.push({ label: 'ICP', text: `${validated} de ${losses.length} perdidos tienen ICP actual validado. Completa esa cobertura antes de interpretar qué perfil pierde más.` });
    }
  }

  const opportunity = findings.find(finding => finding.label === 'ICP' || finding.label === 'Mejor conversión observada');
  const priorities = opportunity && findings.indexOf(opportunity) >= 3 ? [...findings.slice(0, 2), opportunity] : findings.slice(0, 3);
  const budgetFit = topReason?.[0] === budgetReason && priorities.some(finding => finding.label === 'Pérdidas') ? {
    budget: fitSummary(losses.filter(deal => deal.lossReasons?.includes(budgetReason))),
    lost: fitSummary(losses),
    won: fitSummary(deals.filter(deal => pipelineClosedStatus(deal) === 'won')),
  } : null;
  return {
    findings: priorities, recent, budgetFit,
    metrics: [
      { label: 'Creados', value: String(deals.length), detail: 'Deals creados en la cohorte seleccionada.' },
      { label: 'Agendamiento', value: shortRate(booked.length, acquisition.length), detail: `${booked.length} agendados de ${acquisition.length} deals Inbound u Outbound sin fuentes KAM, AE o CS.` },
      { label: 'Concretadas', value: shortRate(held.length, booked.length), detail: `${held.length} concretadas de ${booked.length} agendadas en la misma cohorte de captación.` },
      { label: 'WR de cohorte', value: shortRate(closed.won, closed.total), detail: `${closed.won} ganados de ${closed.total} cerrados comerciales según etapa actual. Incluye solo montos mayores a $0 y excluye churn.` },
      { label: 'Perdidos en desarrollo', value: String(developmentLoss.length), detail: `${developmentLoss.length} pérdidas actuales en desarrollo de ${development.length} deals con esa etapa o pérdida registrada.` },
    ],
  };
}
