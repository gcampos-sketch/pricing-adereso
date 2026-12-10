import * as Dialog from '@radix-ui/react-dialog';
import { ArrowDown, ArrowRight, ArrowUp, BarChart3, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  assistantDestinations, assistantFilters, assistantPeriod,
  type AssistantChart, type AssistantDestination, type AssistantQuestion, type AssistantResult, type AssistantScope,
} from '@/lib/dashboard-assistant';
import './DashboardAssistant.css';

const suggestions = [
  'Grafica el MRR ganado por mes',
  'Compara ganados y perdidos por mes',
  'Grafica el pipeline abierto por etapa',
];
const compactNumber = new Intl.NumberFormat('es-CL', { notation: 'compact', maximumFractionDigits: 1 });
const chartDate = new Intl.DateTimeFormat('es-CL', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Coyhaique',
});
const chartColors = ['#96543c', '#8990a4'];
const errors = {
  unavailable: 'El asistente aún no está habilitado.',
  busy: 'Espera un momento antes de volver a consultar.',
  failed: 'No pudimos responder esta consulta. Puedes volver a intentarlo.',
} as const;

type Turn = {
  id: number;
  question: string;
  scope: string;
  result?: AssistantResult;
};

function SourceDate({ generatedAt }: { generatedAt: string }) {
  const timestamp = Date.parse(generatedAt);
  return <small className="sales-assistant-source">
    HubSpot · Dashboard Comercial{Number.isFinite(timestamp) ? ` · ${chartDate.format(timestamp)}` : ''}
  </small>;
}

function MetricChart({ chart }: { chart: AssistantChart }) {
  const valueFormat = new Intl.NumberFormat('es-CL', chart.unit === 'USD'
    ? { style: 'currency', currency: 'USD' } : { maximumFractionDigits: 0 });
  return (
    <figure className="sales-assistant-chart">
      <figcaption>
        <strong>{chart.title}{chart.unit === 'USD' ? ' · USD' : ''}</strong>
        <span>{chart.scope}</span>
      </figcaption>
      {chart.points.length ? (
        <>
          <ResponsiveContainer width="100%" height={178} minWidth={0}>
            <BarChart data={chart.points} accessibilityLayer margin={{ left: 0, right: 5 }}>
              <CartesianGrid vertical={false} stroke="var(--assistant-border)" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: chart.points.length > 8 ? 9 : 11 }} />
              <YAxis width={35} allowDecimals={chart.unit === 'USD'} tickLine={false} axisLine={false} tick={{ fontSize: 10 }} tickFormatter={value => compactNumber.format(value)} />
              <Tooltip formatter={value => valueFormat.format(Number(value))} />
              {chart.series.length > 1 && <Legend wrapperStyle={{ fontSize: 11 }} />}
              {chart.series.map((series, index) => (
                <Bar key={series.key} dataKey={series.key} name={series.label} fill={chartColors[index]} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
              ))}
            </BarChart>
          </ResponsiveContainer>
          <details>
            <summary>Ver datos</summary>
            <table>
              <thead><tr><th scope="col">{chart.scope.startsWith('Foto') ? 'Etapa' : 'Mes'}</th>
                {chart.series.map(series => <th key={series.key} scope="col">{series.label}</th>)}
              </tr></thead>
              <tbody>{chart.points.map(point => (
                <tr key={point.label}><th scope="row">{point.label}</th>
                  {chart.series.map(series => <td key={series.key}>{valueFormat.format(point[series.key] ?? 0)}</td>)}
                </tr>
              ))}</tbody>
            </table>
          </details>
        </>
      ) : <p className="sales-assistant-source">Sin negocios para estos filtros.</p>}
      <SourceDate generatedAt={chart.generatedAt} />
    </figure>
  );
}

export function DashboardAssistant({ scope, ownerName, ask, onNavigate }: {
  scope: AssistantScope;
  ownerName: string;
  ask: (request: AssistantQuestion) => Promise<AssistantResult>;
  onNavigate: (destination: AssistantDestination) => void;
}) {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [sending, setSending] = useState(false);
  const pending = useRef(false);
  const nextId = useRef(0);
  const end = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLInputElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const scopeKey = JSON.stringify(scope);

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: 'end' });
  }, [open, turns]);

  async function submit(raw: string, retry?: Turn) {
    const message = raw.trim();
    if (!message || pending.current) return;
    const id = retry?.id ?? ++nextId.current;
    const history = turns.flatMap(turn => turn.scope === scopeKey && turn.result && 'answer' in turn.result
      ? [{ question: turn.question, answer: turn.result.answer }] : []).slice(-3);
    const turn = { id, question: message, scope: scopeKey };

    pending.current = true;
    setSending(true);
    setQuestion('');
    setTurns(current => retry ? current.map(item => item.id === id ? turn : item) : [...current.slice(-19), turn]);
    composer.current?.focus();
    let result: AssistantResult;
    try {
      result = await ask({ question: message, history, scope });
    } catch {
      result = { error: 'failed' };
    } finally {
      pending.current = false;
      setSending(false);
    }
    setTurns(current => current.map(item => item.id === id ? { ...item, result } : item));
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void submit(question);
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="sales-assistant-trigger" type="button">
        <Sparkles size={15} aria-hidden="true" />
        Pregunta al Hub
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="sales-assistant-overlay" />
        <Dialog.Content className="sales-assistant-panel" onOpenAutoFocus={event => {
          event.preventDefault();
          title.current?.focus();
        }}>
          <header className="sales-assistant-header">
            <Sparkles size={18} aria-hidden="true" />
            <div>
              <Dialog.Title ref={title} className="sales-assistant-title" tabIndex={-1}>Pregunta al Hub</Dialog.Title>
              <Dialog.Description>{assistantPeriod(scope)} · {assistantFilters(scope, ownerName)}</Dialog.Description>
            </div>
            <Dialog.Close type="button" className="sales-assistant-icon" aria-label="Cerrar asistente">
              <X size={18} aria-hidden="true" />
            </Dialog.Close>
          </header>
          <div className="sales-assistant-history">
            {!turns.length && (
              <div className="sales-assistant-empty">
                <span className="sales-assistant-empty-icon"><BarChart3 size={22} aria-hidden="true" /></span>
                <h3>¿Qué quieres revisar?</h3>
                {suggestions.map(item => (
                  <button key={item} type="button" disabled={sending} onClick={() => void submit(item)}>
                    {item}<ArrowRight size={15} aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
            <div role="log" aria-label="Conversación" aria-live="polite">
              {turns.map(({ result, ...turn }) => {
                const destination = result && 'answer' in result ? result.destination : undefined;
                return (
                  <div className="sales-assistant-turn" key={turn.id}>
                    <p className="sales-assistant-question">{turn.question}</p>
                    {!result ? <p className="sales-assistant-pending">Consultando el Dashboard…</p> :
                      'error' in result ? (
                        <div className="sales-assistant-error">
                          <p>{errors[result.error]}</p>
                          {result.error !== 'unavailable' && <button type="button" disabled={sending} onClick={() => {
                            if (turn.scope === scopeKey) void submit(turn.question, turn);
                            else {
                              setQuestion(turn.question);
                              composer.current?.focus();
                            }
                          }}>{turn.scope === scopeKey ? 'Reintentar' : 'Usar con los filtros actuales'}</button>}
                        </div>
                      ) : (
                        <div className="sales-assistant-answer">
                          <p>{result.answer}</p>
                          {result.chart && <MetricChart chart={result.chart} />}
                          {result.source && <div className="sales-assistant-source">
                            {result.source.scope}<SourceDate generatedAt={result.source.generatedAt} />
                          </div>}
                          {destination && (
                            <button type="button" className="sales-assistant-link" onClick={() => {
                              setOpen(false);
                              onNavigate(destination);
                            }}>
                              Ir a {assistantDestinations[destination]} <ArrowRight size={14} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      )}
                  </div>
                );
              })}
            </div>
            <div ref={end} />
          </div>
          {turns.length > 2 && (
            <button type="button" className="sales-assistant-latest" onClick={() => end.current?.scrollIntoView({ block: 'end' })}>
              <ArrowDown size={13} aria-hidden="true" /> Ir al final
            </button>
          )}
          <form className="sales-assistant-composer" onSubmit={onSubmit}>
            <input ref={composer} value={question} maxLength={800} onChange={event => setQuestion(event.target.value)} placeholder="Pregunta sobre tus reportes…" aria-label="Tu pregunta" />
            <button className="sales-assistant-send" type="submit" disabled={!question.trim() || sending} aria-label="Enviar pregunta">
              <ArrowUp size={17} aria-hidden="true" />
            </button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
