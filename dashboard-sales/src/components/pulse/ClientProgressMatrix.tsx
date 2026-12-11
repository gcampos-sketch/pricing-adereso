import { Cell, CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts';
import type { ClientProgressCompany, ClientProgressProject } from '@/lib/client-progress';

type AccountGroup = { company: ClientProgressCompany; rows: ClientProgressProject[] };
const integer = new Intl.NumberFormat('es-CL', { notation: 'compact', maximumFractionDigits: 1 });
const dollars = new Intl.NumberFormat('es-CL', { currency: 'USD', style: 'currency', maximumFractionDigits: 0 });
const healthColors: Record<string, string> = {
  Alto: '#23b78a', Medio: '#edbf48', Bajo: '#e88945', Riesgo: '#ed6666',
  'Riesgo Fuga': '#ed6666', Churn: '#b77bd6',
};
const unknownHealth = '#9ca3af';
const logDomain: [(min: number) => number, (max: number) => number] = [min => min / 1.25, max => max * 1.25];

export function ClientProgressMatrix({ companies, onCompany }: {
  companies: AccountGroup[];
  onCompany: (id: string) => void;
}) {
  const points = companies.flatMap(({ company, rows }) => {
    const { id, name, employees, mrrUsd, health } = company;
    return employees && mrrUsd && Number.isInteger(employees)
      ? [{ id, name, employees, mrrUsd, health: health ?? 'Sin dato', deals: rows.length }]
      : [];
  });
  const healthStates = [...new Set(points.map(point => point.health))];
  return <section className="client-progress-matrix" aria-label="Tamaño de empresa y MRR">
    <h2>Tamaño de empresa y MRR</h2>
    <p>{points.length} de {companies.length} empresas con empleados y MRR positivo registrado.
      Cada burbuja representa una empresa y su tamaño indica cuántos deals coinciden con los filtros.</p>
    {points.length ? <>
      <ResponsiveContainer width="100%" height={340} minWidth={0}>
        <ScatterChart margin={{ top: 20, right: 24, bottom: 26, left: 8 }}>
          <CartesianGrid stroke="var(--border)" />
          <XAxis type="number" scale="log" domain={logDomain} dataKey="employees"
            name="Empleados" tickFormatter={value => integer.format(value)} allowDecimals={false}
            label={{ value: 'Empleados · escala logarítmica', position: 'bottom', fill: 'currentColor', fontSize: 12 }} />
          <YAxis type="number" scale="log" domain={logDomain} dataKey="mrrUsd"
            name="MRR neto en USD" width={75}
            label={{ value: 'MRR neto USD · log', angle: -90, position: 'insideLeft', fill: 'currentColor', fontSize: 11 }} tickFormatter={value => 'US$' + integer.format(value)} />
          <ZAxis type="number" dataKey="deals" name="Deals visibles" range={[65, 380]} />
          <Tooltip content={({ active, payload }) => {
            const point = payload?.[0]?.payload as typeof points[number] | undefined;
            return active && point ? <div className="client-progress-tooltip">
              <strong>{point.name}</strong>
              <div>{dollars.format(point.mrrUsd)} al mes · {point.employees} empleados</div>
              <div>Salud en HubSpot · {point.health}</div>
              <div>{point.deals} {point.deals === 1 ? 'deal visible' : 'deals visibles'}</div>
            </div> : null;
          }} />
          <Scatter data={points} onClick={point => onCompany(point.id)} isAnimationActive={false}>
            {points.map(point => <Cell key={point.id} fill={healthColors[point.health] ?? unknownHealth} fillOpacity={0.78} />)}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
      <ul className="client-progress-chart-legend" aria-label="Salud HubSpot">
        {healthStates.map(health => <li key={health}>
          <span aria-hidden="true" style={{ background: healthColors[health] ?? unknownHealth }} />{health}
        </li>)}
      </ul>
      <label className="client-progress-chart-select">Abrir ficha de empresa <select value="" onChange={event => onCompany(event.target.value)}>
        <option value="" disabled>Selecciona una empresa</option>
        {points.map(point => <option value={point.id} key={point.id}>{point.name} · {point.health} · {dollars.format(point.mrrUsd)}</option>)}
      </select></label>
    </> : <p className="empty-state">No hay empresas con ambos datos para estos filtros.</p>}
    <p>MRR neto mensual en USD y empleados de HubSpot. El color muestra la salud registrada por CS en HubSpot. <a href="https://datahub.adere.so/cs/health-index" target="_blank" rel="noreferrer">Ver CHI en DataHub</a></p>
  </section>;
}
