import { useState } from 'react';
import { Activity, ChevronDown, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { highestOpportunityRisk, implementationRisk, implementationStage, opportunityRisks, opportunityStatus } from '@/lib/deal-health';
import type { DealDTO } from '@/lib/pulse-types';

const trendTone = (trend?: string) => trend === 'Mejora' ? 'ok' : trend === 'Empeora' ? 'bad' : 'neutral';
const trendLabel = (trend?: string) => trend === 'Mejora' ? '↗ Mejora' : trend === 'Empeora' ? '↘ Empeora' : trend === 'Estable' ? '→ Estable' : trend || 'Sin tendencia';
function Tag({ label, tone = 'neutral' }: { label: string; tone?: string }) {
  return <span className="deal-health-tag" data-tone={tone}>{label}</span>;
}
function Field({ label, value }: { label: string; value?: string | undefined }) {
  return value ? <div className="deal-health-field"><dt>{label}</dt><dd>{value}</dd></div> : null;
}
const forecastLabels: Record<string, string> = { commit: 'Comprometido', upside: 'Potencial adicional', pipeline: 'En pipeline', best_case: 'Mejor escenario', omitted: 'Excluido', closed: 'Cerrado', unclassified: 'Sin clasificar' };
const dateLabel = (raw?: string) => {
  if (!raw) return undefined;
  const date = new Date(/^\d{13}$/.test(raw) ? Number(raw) : raw);
  return Number.isFinite(date.valueOf()) ? date.toLocaleDateString('es-CL', { timeZone: 'UTC' }) : undefined;
};
export function ProjectHealthSummary({ deal }: { deal: DealDTO }) {
  const h = deal.health?.implementation;
  if (!implementationStage(deal.stageId)) return <span className="deal-health-empty">—</span>;
  const independent = h?.adobo_salud_implementacion;
  const based = h?.adobo_salud_implementacion_basada_en_diio;
  const native = h?.score_de_salud_de_implementacion;
  const risk = h?.adobo_nivel_de_riesgo_implementacion;
  const trend = h?.adobo_tendencia_salud_implementacion;
  const basedTrend = h?.adobo_tendencia_salud_implementacion_diio;
  if (!h || !Object.keys(h).length) return <span className="deal-health-empty">Sin evaluación</span>;
  return <span className="deal-health-summary">
    <span className="deal-health-line">
      {risk && <Tag label={risk} tone={implementationRisk(risk)} />}
      {independent != null && <strong>{independent}<small>/100</small></strong>}
      {independent == null && based == null && native == null && !risk && <span className="deal-health-empty">Sin score</span>}
      {trend && <span className="deal-health-trend" data-tone={trendTone(trend)}>{trendLabel(trend)}</span>}
    </span>
    {(based != null || native != null || basedTrend) && <span className="deal-health-secondary">{based != null ? `Con DIIO · ${based}/100` : native != null ? `Diio · ${native}/100` : 'Con DIIO'}{basedTrend && <span data-tone={trendTone(basedTrend)}>{trendLabel(basedTrend)}</span>}</span>}
  </span>;
}
export function ProjectHealthDetail({ deal }: { deal: DealDTO }) {
  const h = deal.health?.implementation;
  if (!h || !Object.keys(h).length) return <p className="deal-health-empty">Sin evaluación de implementación registrada en HubSpot.</p>;
  return <div className="deal-health-detail">
    <section><h4>Adobo independiente</h4><div className="deal-health-line">
      {h.adobo_nivel_de_riesgo_implementacion && <Tag label={h.adobo_nivel_de_riesgo_implementacion} tone={implementationRisk(h.adobo_nivel_de_riesgo_implementacion)} />}
      <strong>{h.adobo_salud_implementacion != null ? h.adobo_salud_implementacion + '/100' : 'Sin score'}</strong><span data-tone={trendTone(h.adobo_tendencia_salud_implementacion)}>{trendLabel(h.adobo_tendencia_salud_implementacion)}</span></div>
      <dl><Field label="Motivo de salud" value={h.adobo_motivo_salud_implementacion || 'Sin motivo registrado'}/><Field label="Motivo del último cambio" value={h.adobo_motivo_cambio_salud_implementacion}/></dl>
    </section>
    <section><h4>Adobo basado en DIIO</h4><div className="deal-health-line"><strong>{h.adobo_salud_implementacion_basada_en_diio != null ? h.adobo_salud_implementacion_basada_en_diio + '/100' : 'Sin score'}</strong><span data-tone={trendTone(h.adobo_tendencia_salud_implementacion_diio)}>{trendLabel(h.adobo_tendencia_salud_implementacion_diio)}</span></div>
      <dl><Field label="Motivo de salud" value={h.motivo_del_score_de_implementacion || 'Sin motivo registrado'}/><Field label="Motivo del último cambio" value={h.adobo_motivo_cambio_salud_implementacion_diio}/><Field label="Fecha informada por Diio" value={dateLabel(h.ultima_actualizacion_de_salud)}/><Field label="Score nativo DIIO" value={h.score_de_salud_de_implementacion != null ? h.score_de_salud_de_implementacion + '/100' : undefined}/></dl>
    </section>
  </div>;
}
export function DealHealthCell({ deal, kind, card = false }: { deal: DealDTO; kind: 'opportunity' | 'implementation'; card?: boolean }) {
  const [open, setOpen] = useState(false);
  const o = deal.health?.opportunity;
  const status = opportunityStatus(o?.diio__salud_de_la_oportunidad);
  const risks = opportunityRisks(o?.diio__riesgos_de_la_oportunidad);
  const worst = highestOpportunityRisk(risks);
  const project = kind === 'implementation';
  if (project && !implementationStage(deal.stageId)) return <span className="deal-health-empty">—</span>;
  const hasData = project ? Object.keys(deal.health?.implementation ?? {}).length > 0 : Object.keys(o ?? {}).length > 0;
  if (!hasData) return <span className="deal-health-empty">{project ? (card ? 'Salud del proyecto · Sin evaluación' : 'Sin evaluación') : 'Sin dato DIIO'}</span>;
  const title = project ? 'Salud del proyecto' : 'Salud de la negociación';
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild><button type="button" className={`deal-health-trigger${card ? ' deal-health-card-trigger' : ''}`} aria-label={`${title} de ${deal.name}: ver detalles`} onClick={e => e.stopPropagation()}>
      {card && <span className="deal-health-card-label"><Activity size={13}/>{title}</span>}
      {project ? <ProjectHealthSummary deal={deal}/> : <span className="deal-health-summary"><span className="deal-health-line"><Tag label={status.label} tone={status.tone}/></span>{risks.length > 0 && <span className="deal-health-secondary" data-tone={worst?.tone}>{risks.length} {risks.length === 1 ? 'riesgo' : 'riesgos'} · {worst?.label}</span>}</span>}
      <ChevronDown size={12} className="deal-health-chevron" aria-hidden="true"/>
    </button></PopoverTrigger>
    <PopoverContent className="deal-health-popup adobo-score-popup" align="start" sideOffset={8} collisionPadding={12} focusBackdrop={false} aria-label={title} data-adobo-score-popup="true" onEscapeKeyDown={e => {e.preventDefault();e.stopPropagation();setOpen(false);}}>
      <header className="adobo-score-popup-heading"><div><h3>{title}</h3><p>{deal.name} · Negocio HubSpot</p></div><button type="button" aria-label="Cerrar detalle" onClick={() => setOpen(false)}><X size={16}/></button></header>
      {project ? <ProjectHealthDetail deal={deal}/> : <div className="deal-health-detail"><section><div className="deal-health-line"><Tag label={status.label} tone={status.tone}/><small>DIIO Oportunidades</small></div>
      <h4>Riesgos registrados</h4>{risks.length ? <div className="deal-health-risks">{risks.map((r,i) => <div key={i}><Tag label={r.label} tone={r.tone}/><p>{r.text}</p></div>)}</div> : <p className="deal-health-empty">Sin riesgos registrados en la propiedad; no implica ausencia de riesgo.</p>}</section>
      <section><dl><Field label="Forecast DIIO" value={forecastLabels[o?.diio__forecast_de_la_oportunidad ?? ''] ?? o?.diio__forecast_de_la_oportunidad}/><Field label="Probabilidad DIIO (valor original)" value={o?.diio__probabilidad_de_cierre}/><Field label="Cierre estimado DIIO" value={dateLabel(o?.diio__fecha_estimada_de_cierre)}/><Field label="Pendientes" value={o?.diio__pendientes_de_la_oportunidad}/><Field label="Resumen" value={o?.diio__resumen_de_la_oportunidad}/></dl></section></div>}
    </PopoverContent>
  </Popover>;
}
