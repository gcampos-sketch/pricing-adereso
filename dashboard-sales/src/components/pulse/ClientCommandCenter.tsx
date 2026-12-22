import { AlertTriangle, ArrowDown, ArrowDownUp, ArrowUp, Clock3, HeartPulse, TrendingUp, Users } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { ClientProgressCompany, ClientProgressProject } from '@/lib/client-progress';
import { companyValue, companyNumber, companyScore, companyRisk, companyTrend, companyHasDiio, matchesCompanyFilter, compareClientPriority, companyRiskMonths, type CompanyFilter } from '@/lib/client-command';
import { compareCompanyHealth, companySentimentIndicator, compareCompanySentiment } from '@/lib/company-health-view';
import { ExpandableCellText } from './ExpandableCellText';
import './ClientCommandCenter.css';

export type CommandGroup = { company: ClientProgressCompany; rows: ClientProgressProject[] };
const fmt = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const scoreLabel = (score: number | null) => score === null ? 'Sin evaluar' : score.toLocaleString('es-CL', { maximumFractionDigits: 1 }) + '/100';
const riskTone = (risk: string) => risk === 'Alto' ? 'red' : risk === 'Medio' ? 'amber' : risk === 'Bajo' ? 'green' : 'neutral';

function Meter({ value, total, tone }: { value: number; total: number; tone: string }) {
  return <span className="cc-meter" aria-hidden="true"><span data-tone={tone} style={{ width: (total ? value / total * 100 : 0) + '%' }} /></span>;
}

export function ClientCommandCenter({ groups, filter, onFilter, asOf }: {
  groups: CommandGroup[]; filter: CompanyFilter; onFilter: (filter: CompanyFilter) => void; asOf: string;
}) {
  const companies = groups.map(g => g.company);
  const total = companies.length;
  const months = companyRiskMonths(companies, asOf);
  const evaluated = companies.filter(c => companyScore(c) !== null).length;
  const diio = companies.filter(companyHasDiio).length;
  const count = (key: CompanyFilter) => companies.filter(c => matchesCompanyFilter(c, key)).length;
  const knownOverdue = companies.filter(c => ['Vencidos de Adereso','Vencidos del cliente'].some(label => companyNumber(c,'opportunity',label) !== null)).length;
  const knownExpansion = companies.filter(c => companyNumber(c,'opportunity','Potencial de expansión') !== null).length;
  const attention = companies.filter(c => matchesCompanyFilter(c, 'attention'));
  const attentionMrr = attention.filter(c => c.mrrUsd !== null);
  const choose = (key: CompanyFilter) => onFilter(filter === key ? 'all' : key);
  const tiles = [
    { key:'all', icon:Users, title:'Empresas en servicio', value:total, meta:'Con negocio vinculado en etapa 8', tone:'neutral' },
    { key:'attention', icon:AlertTriangle, title:'Requieren intervención', value:count('attention'), meta:attentionMrr.length ? fmt.format(attentionMrr.reduce((sum,c)=>sum+(c.mrrUsd ?? 0),0))+' MRR neto · '+attentionMrr.length+'/'+attention.length+' con dato' : 'Riesgo alto o señal crítica registrada', tone:'red' },
    { key:'overdue', icon:Clock3, title:'Compromisos vencidos', value:knownOverdue ? count('overdue') : '—', meta:knownOverdue + '/' + total + ' con datos Diio', tone:'amber' },
    { key:'expansion', icon:TrendingUp, title:'Potencial de expansión', value:knownExpansion ? count('expansion') : '—', meta:knownExpansion + '/' + total + ' con evaluación Diio', tone:'green' },
    { key:'unscored', icon:HeartPulse, title:'Sin salud Adobo', value:total-evaluated, meta:evaluated + '/' + total + ' con score registrado', tone:'neutral' },
  ] as const;
  return <section className="client-command" aria-label="Centro de mando de clientes">
    <div className="cc-section-heading"><div><h2>Centro de mando</h2><p>Salud, riesgo y oportunidades de la cartera filtrada</p><small className="cc-muted">Empresas con negocio en etapa 8; esta cartera no equivale al conteo de cuentas conciliadas de Inicio. Las señales pueden coincidir y no se suman.</small></div></div>
    <div className="cc-widgets">{tiles.map(tile => <button key={tile.key} type="button" className="cc-widget" data-tone={tile.tone} aria-pressed={filter === tile.key} onClick={() => choose(tile.key)}>
      <span className="cc-widget-label"><tile.icon size={16} aria-hidden="true" />{tile.title}</span><strong>{tile.value}</strong><small>{tile.meta}</small>
    </button>)}</div>
    <div className="cc-charts">
      <section className="cc-panel"><h3>Riesgo de la cuenta <small>Adobo</small></h3>
        <div className="cc-bars">{(['Alto','Medio','Bajo','Sin evaluar'] as const).map((key) => <button key={key} className="cc-bar" type="button" aria-pressed={filter===key} onClick={()=>choose(key)}><span>{key}</span><Meter value={count(key)} total={total} tone={riskTone(key)}/><b>{count(key)}</b></button>)}</div>
      </section>
      <section className="cc-panel"><h3>Tendencia registrada <small>Adobo</small></h3>
        <div className="cc-bars">{([{key:'Mejora',label:'Mejora',tone:'green'},{key:'Estable',label:'Estable',tone:'blue'},{key:'Empeora',label:'Empeora',tone:'red'},{key:'trend-unknown',label:'Sin evaluar',tone:'neutral'}] as const).map(item=><button key={item.key} className="cc-bar" type="button" aria-pressed={filter===item.key} onClick={()=>choose(item.key)}><span>{item.label}</span><Meter value={count(item.key)} total={total} tone={item.tone}/><b>{count(item.key)}</b></button>)}</div>
        <small className="cc-muted">Estado de tendencia actual, no serie histórica.</small>
      </section>
      <section className="cc-panel"><h3>Cobertura de salud</h3>
        <div className="cc-coverage"><span>Adobo <b>{evaluated}/{total}</b></span><Meter value={evaluated} total={total} tone="blue"/>
          <button type="button" aria-pressed={filter==='diio'} onClick={()=>choose('diio')}>Diio <b>{diio}/{total}</b></button><Meter value={diio} total={total} tone="purple"/></div>
        <small className="cc-muted">Sin datos no significa que la cuenta esté sana.</small>
      </section>
    </div>
    <section className="cc-panel cc-history"><header><div><h3>Evolución del riesgo · últimos 6 meses</h3><small className="cc-muted">Cohorte actual filtrada · valores históricos de HubSpot, no tamaño histórico de la cartera.</small></div></header>
      {months.some(m=>m.counts.Alto+m.counts.Medio+m.counts.Bajo>0) ? <>
        <div className="cc-history-legend">{(['Alto','Medio','Bajo','Sin evaluar'] as const).map(key=><span key={key}><i data-tone={riskTone(key)} />{key}</span>)}</div>
        <div className="cc-history-bars" role="list" aria-label="Distribución mensual del riesgo registrado de la cartera actual">
          {months.map(m=><div key={m.label} className="cc-history-month" role="listitem" aria-label={m.label+(m.partial?' parcial':'')+' · '+Object.entries(m.counts).map(([k,v])=>k+': '+v).join(' · ')}><div className="cc-history-stack" aria-hidden="true">
            {(['Alto','Medio','Bajo','Sin evaluar'] as const).map(key=>m.counts[key]>0 && <span key={key} data-tone={riskTone(key)} style={{flex:m.counts[key]}}>{m.counts[key] >= Math.max(1,total*.12) ? m.counts[key] : ''}</span>)}</div>
            <small>{m.label}{m.partial?' *':''}</small></div>)}
        </div><small className="cc-muted">* Mes actual parcial. Gris: sin versión histórica válida.</small>
      </> : <p className="cc-muted">Sin versiones históricas válidas para esta cartera. No se reconstruye el pasado desde el score actual.</p>}
    </section>
  </section>;
}

export function CompanySentimentBadge({ value, prefix = true }: { value?: string | null | undefined; prefix?: boolean }) {
  const { label, tone } = companySentimentIndicator(value);
  return <small className="cp-sentiment-chip" data-sentiment-tone={tone} title="Último sentimiento válido registrado en HubSpot · Diio (no equivale a salud de la cuenta)">{prefix ? 'Sentimiento Diio · ' : ''}{label}</small>;
}

const priorityColumns = [
  { key: 'name', label: 'Cliente', initial: 'asc' },
  { key: 'cs', label: 'Salud CS', initial: 'asc' },
  { key: 'score', label: 'Salud Adobo', initial: 'asc' },
  { key: 'risk', label: 'Riesgo Adobo', initial: 'asc' },
  { key: 'diio', label: 'Diio', initial: 'asc' },
  { key: 'sentiment', label: 'Sentimiento Diio', initial: 'asc' },
  { key: 'mrr', label: 'MRR neto', initial: 'desc' },
  { key: 'action', label: 'Acción recomendada', initial: 'asc' },
] as const;
type PriorityColumn = typeof priorityColumns[number]['key'];
type PrioritySort = { key: PriorityColumn; direction: 'asc' | 'desc' };
const priorityCollator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

function comparePriorityColumn(a: ClientProgressCompany, b: ClientProgressCompany, sort: PrioritySort) {
  const descending = sort.direction === 'desc';
  // Reuse native health severity ordering; unknown states remain last in both directions.
  if (sort.key === 'cs') return compareCompanyHealth(a.health || 'Sin dato', b.health || 'Sin dato', 'cs', descending);
  if (sort.key === 'diio') return compareCompanyHealth(companyValue(a, 'opportunity', 'Salud de la cuenta') ?? 'Sin dato', companyValue(b, 'opportunity', 'Salud de la cuenta') ?? 'Sin dato', 'diio', descending);
  if (sort.key === 'sentiment') return compareCompanySentiment(a.diioSentiment, b.diioSentiment, descending);
  if (sort.key === 'risk') return compareCompanyHealth(companyRisk(a), companyRisk(b), 'adobo', descending);
  const value = (company: ClientProgressCompany) => sort.key === 'score' ? companyScore(company)
    : sort.key === 'mrr' ? company.mrrUsd
    : sort.key === 'action' ? companyValue(company, 'adobo', 'Acción recomendada')
    : company.name;
  const left = value(a), right = value(b);
  if (left === null || right === null) return Number(left === null) - Number(right === null);
  const diff = typeof left === 'number' && typeof right === 'number' ? left - right : priorityCollator.compare(String(left), String(right));
  return descending ? -diff : diff;
}

function HealthReason({ reason, label, companyName }: { reason?: string | null; label: string; companyName: string }) {
  return <div style={{ marginTop: 8, color: 'var(--muted-foreground)', fontSize: '.7rem' }}>
    <small style={{ fontWeight: 600 }}>Motivo de salud</small>
    {reason?.trim() ? <ExpandableCellText text={reason.trim()} label={label + ' · ' + companyName} /> : <span>Sin motivo registrado</span>}
  </div>;
}

export function ClientPriorityTable({ groups, filter, onReset, isPinned, renderDetail }: {
  groups: CommandGroup[]; filter: CompanyFilter; onReset: () => void; isPinned: (id: string) => boolean; renderDetail: (group: CommandGroup) => ReactNode;
}) {
  const [sort, setSort] = useState<PrioritySort | null>(null);
  const rows = groups.filter(g => matchesCompanyFilter(g.company, filter)).sort((a,b) =>
    Number(isPinned(b.company.id)) - Number(isPinned(a.company.id)) ||
    (sort ? comparePriorityColumn(a.company, b.company, sort) : compareClientPriority(a.company, b.company)) ||
    priorityCollator.compare(a.company.name, b.company.name));
  const toggleSort = (column: typeof priorityColumns[number]) => setSort(current =>
    current?.key === column.key
      ? { key: column.key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
      : { key: column.key, direction: column.initial });
  return <section className="cc-panel cc-priority" aria-label="Priorización de cartera">
    <header><div><h3>Prioridad de seguimiento</h3><small>{rows.length} de {groups.length} empresas · fijadas primero, {sort ? 'luego por ' + priorityColumns.find(column => column.key === sort.key)?.label : 'luego señales de riesgo'}</small></div><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{sort && <button className="tab" type="button" onClick={() => setSort(null)}>Restaurar prioridad</button>}{filter !== 'all' && <button className="tab" type="button" onClick={onReset}>Quitar filtro ×</button>}</div></header>
    <div className="cc-table-scroll"><table><thead><tr>{priorityColumns.map(column => {
      const active = sort?.key === column.key;
      const Icon = active ? sort.direction === 'asc' ? ArrowUp : ArrowDown : ArrowDownUp;
      return <th key={column.key} scope="col" aria-sort={active ? sort.direction === 'asc' ? 'ascending' : 'descending' : undefined}>
        <button type="button" onClick={() => toggleSort(column)} title={'Ordenar por ' + column.label}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, textAlign: 'left', cursor: 'pointer', color: active ? 'var(--foreground)' : 'inherit', fontWeight: active ? 650 : 'inherit' }}>
          {column.label}<Icon size={12} aria-hidden="true" style={{ flexShrink: 0, opacity: active ? 1 : .55 }} />
        </button>
      </th>;
    })}<th scope="col">Detalle</th></tr></thead><tbody>
    {rows.map(group => {
      const c = group.company, score = companyScore(c), risk = companyRisk(c), trend = companyTrend(c);
      return <tr key={c.id}><td><strong>{c.name}</strong><small>{c.owner ?? 'Sin comercial'} · CS {c.csm ?? 'sin asignar'}{isPinned(c.id) ? ' · Fijada' : ''}</small></td>
        <td>{c.health || 'Sin dato'}</td>
        <td><span className="cc-score">{scoreLabel(score)}</span>{score !== null && <Meter value={score} total={100} tone={riskTone(risk)}/>}<small>{trend === 'Sin evaluar' ? 'Sin tendencia' : trend}</small></td>
        <td><span className="cc-tag" data-tone={riskTone(risk)}>{risk}</span><HealthReason reason={companyValue(c,'adobo','Motivos de riesgo')} label="Motivo Adobo" companyName={c.name} /></td>
        <td>{companyValue(c,'opportunity','Salud de la cuenta') ?? 'Sin evaluar'}<small>Críticos: {companyNumber(c,'opportunity','Riesgos críticos abiertos') ?? '—'}</small><small>Vencidos: {companyNumber(c,'opportunity','Vencidos de Adereso') ?? '—'} / {companyNumber(c,'opportunity','Vencidos del cliente') ?? '—'}</small><HealthReason reason={c.diioHealthReason ?? null} label="Motivo Diio" companyName={c.name} /></td>
        <td><CompanySentimentBadge value={c.diioSentiment} prefix={false} /></td>
        <td>{c.mrrUsd === null ? '—' : fmt.format(c.mrrUsd)}</td><td>{companyValue(c,'adobo','Acción recomendada') ?? 'Sin recomendación'}</td><td>{renderDetail(group)}</td></tr>;
    })}</tbody></table></div>
    {!rows.length && <p className="cc-empty">No hay empresas para este filtro.</p>}
  </section>;
}
