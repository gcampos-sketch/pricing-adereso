import { DiioSource } from './DiioSource';
import { useId, useMemo, useState } from 'react';
import { caseCombination, caseGroups, NO_CASE, axes, analysisLabels, axisValues, filterValue, type Axis, type CaseDeal } from '@/lib/diio-use-cases';
import type { DealDTO } from '@/lib/pulse-types';
import './UseCases.css';

export function DiioCase({ deal }: { deal: CaseDeal }) {
  if (!deal.useCases) return null;
  const text = caseCombination(deal);
  return <small className="diio-preview"><span>{text}</span><DiioSource value={text} /></small>;
}

type Row = CaseDeal & { id: string };
export function CaseFilter({ deals, value, onChange }: {
  deals: readonly Row[]; value: string; onChange: (next: string) => void;
}) {
  const inputId = useId();
  const groups = useMemo(() => {
    const labels = new Map(axes.map(axis => [axis, new Set<string>()]));
    for (const deal of deals) {
      for (const axis of axes) {
        if (axis !== 'cases' && !deal.diio) continue;
        const values = axisValues(deal, axis);
        for (const label of values.length ? values : [axis === 'cases' ? NO_CASE : 'Sin dato']) {
          labels.get(axis)!.add(filterValue(axis, label));
        }
      }
    }
    return [...labels].filter(([, values]) => values.size);
  }, [deals]);
  return <label className="diio-case-filter" htmlFor={inputId}>
    <span>Caso y diagnóstico<DiioSource /></span>
    <select id={inputId} value={value} onChange={event => onChange(event.target.value)} title={value || 'Todos los casos'}>
      <option value="">Todo Diio</option>
      {value && !groups.some(([, values]) => values.has(value)) && <option value={value}>{value} (0)</option>}
      {groups.map(([axis, options]) => <optgroup key={axis} label={analysisLabels[axis]}>
        {[...options].sort((a,b) => a.localeCompare(b, 'es', { numeric: true })).map(name =>
          <option key={name} value={name}>{name}</option>)}
      </optgroup>)}
    </select>
  </label>;
}

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const amount = (deals: DealDTO[]) => usd.format(deals.reduce((sum, deal) => sum + deal.amountValue, 0));

export function CaseAnalysis({ deals, wonIds, onOpen, standalone = false }: {
  deals: DealDTO[]; wonIds?: ReadonlySet<string>; standalone?: boolean; onOpen: (name: string, members: DealDTO[], caseName: string) => void;
}) {
  const [choice, setAxis] = useState<Axis | null>(null);
  const axis = choice ?? (deals.some(deal => deal.useCases) ? 'cases' : deals.some(deal => deal.diio?.channels) ? 'channels' : 'cases');
  const { rows, total, known, multiple } = caseGroups(deals, axis);
  if (!total || !deals.some(deal => deal.useCases !== undefined)) {
    return standalone ? <p>{total ? 'Los negocios visibles no tienen datos de Diio.' : 'No hay negocios con los filtros actuales.'}</p> : null;
  }
  const heading = <>
    Diio · {wonIds ? 'Win rate por ' : ''}{analysisLabels[axis]}<DiioSource />
    <span>{axis === 'cases' || axis === 'channels' || axis === 'volume' ? known + ' de ' + total + ' con dato' : total + ' negocios'}</span>
  </>;
  const analysis = <>
    <div className="diio-axes">{axes.map(key => <button key={key} type="button" className="tab" aria-pressed={axis === key}
      data-active={axis === key} onClick={() => setAxis(key)}>{analysisLabels[key]}</button>)}</div>
    {axis === 'cases' && known === 0 && <p>Sin casillas marcadas. Hay {deals.filter(deal => deal.diio?.hasCaseText).length} negocios con descripción libre. Abre Diio en la fila para leerla.</p>}
    <p>{axis === 'spiced' && 'SPICED mide campos registrados. '} {wonIds && 'Solo cierres con monto positivo. '}
      {multiple > 0 && <>{multiple} con varias opciones. Cada fila incluye el monto completo del negocio. Las filas se superponen.</>}</p>
    <div className="diio-case-scroll"><table>
      <thead><tr><th>{analysisLabels[axis]}<DiioSource /></th><th>Deals</th>{wonIds && <><th>Ganados</th><th>Perdidos</th><th>WR</th></>}<th>{wonIds ? 'MRR ganado' : 'MRR'}</th></tr></thead>
      <tbody>{rows.map(({ name, members }) => {
        const wins = wonIds ? members.filter(deal => wonIds.has(deal.id)) : members;
        const losses = wonIds ? members.filter(deal => !wonIds.has(deal.id)) : [];
        const detail = (list: DealDTO[], label: string) => list.length
          ? <button type="button" aria-label={label + ' · ' + name + ' · ' + list.length} onClick={() => onOpen(label + ' · ' + filterValue(axis, name), list, filterValue(axis, name))}>{list.length}</button> : '0';
        return <tr key={name} data-empty={name === NO_CASE}>
          <th scope="row">{name}</th><td>{detail(members, 'Deals')}</td>
          {wonIds && <><td>{detail(wins, 'Ganados')}</td><td>{detail(losses, 'Perdidos')}</td><td>{(100 * wins.length / members.length).toFixed(1)}%</td></>}
          <td>{amount(wins)}</td>
        </tr>;
      })}</tbody>
    </table></div>
  </>;
  return standalone
    ? <section className="diio-cases"><h3 className="diio-cases-heading">{heading}</h3>{analysis}</section>
    : <details className="diio-cases"><summary>{heading}</summary>{analysis}</details>;
}
