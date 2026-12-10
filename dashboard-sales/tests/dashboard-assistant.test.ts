import { expect, test } from 'bun:test';
import { assistantQuestionSchema, type AssistantQuestion } from '../src/lib/dashboard-assistant';
import { readAssistantMetric } from '../src/lib/dashboard-assistant-metrics';
import { answerDashboardQuestion, dashboardAssistantConfigured } from '../src/lib/dashboard-assistant.server';
import type { DealDTO, PeriodStats, PulseReport } from '../src/lib/pulse-types';

function deal(id: string, overrides: Partial<DealDTO> = {}): DealDTO {
  return {
    id, ownerId: '331766554', segment: 'Inbound', amountValue: 100, closeDateValue: '2026-11-01T00:00:00Z',
    dealType: 'newbusiness', productToHire: 'Desk', stage: 'E4', stageId: '1181334581',
    name: 'Nombre privado', nextStep: 'Nota privada', ...overrides,
  } as DealDTO;
}

const wonDeals = [
  deal('1'), deal('1'),
  deal('2', { dealType: 'renewal' }),
  deal('3', { productToHire: 'Billetera' }),
  deal('4', { ownerId: '91603512' }),
  deal('5', { segment: 'Upsell' }),
];
const lostDeals = [deal('6'), deal('7', { closeDateValue: '2026-12-10' })];
const pulse = {
  generatedAt: '2026-12-10T14:30:00Z',
  periods: { data: { '2026-Q4': { team: { wonDeals, lostDeals } as PeriodStats, owners: {} } } },
  stageJourneys: [{ deal: deal('1', { stageId: '174677684' }), entered: { E6: '2026-10-15T14:00:00Z' } }],
  drilldowns: { 'team-open': { deals: [deal('8'), deal('8'), deal('9', { ownerId: '91603512' })] } },
} as unknown as PulseReport;
const request: AssistantQuestion = {
  question: 'Grafica el MRR ganado por mes',
  history: [],
  scope: { role: 'AE', year: '2026', quarter: '4', owner: '331766554', dealType: 'inbound', dateBasis: 'close' },
};

test('MRR usa octubre a diciembre, deduplica y respeta cuota, tipo y comercial', () => {
  const evidence = readAssistantMetric(pulse, request.scope, 'won_mrr');
  expect(evidence?.chart.points.map(point => point.value)).toEqual([0, 100, 0]);
  expect(evidence?.chart.scope).toContain('Fecha de cierre');
  expect(evidence?.destination).toBe('comercial');
});

test('la base E6 mueve el ganado a su mes de entrada y los cierres conservan su propia base', () => {
  const scope = { ...request.scope, dateBasis: 'stage6' as const };
  expect(readAssistantMetric(pulse, scope, 'won_mrr')?.chart.points.map(point => point.value)).toEqual([100, 0, 0]);
  expect(readAssistantMetric(pulse, scope, 'closed_deals')?.chart.points.map(point => [point.value, point.other]))
    .toEqual([[0, 0], [3, 1], [0, 1]]);
});

test('una foto de pipeline ignora el trimestre y una consulta histórica sin cobertura no fabrica ceros', () => {
  const scope = { ...request.scope, year: '2025' };
  expect(readAssistantMetric(pulse, scope, 'won_mrr')).toBeUndefined();
  expect(readAssistantMetric(pulse, scope, 'open_pipeline')?.chart.points).toEqual([{ label: 'E4', value: 1 }]);
});

test('el agregado conserva su cobertura cuando el snapshot solo contiene parte del año', () => {
  const evidence = readAssistantMetric(pulse, { ...request.scope, quarter: 'all' }, 'won_mrr');
  expect(evidence?.chart.points).toHaveLength(3);
  expect(evidence?.chart.scope).toContain('2026 Q4');
  expect(evidence?.chart.scope).not.toContain('Año 2026');
});

test('acepta solo valores de filtro explícitos y acota mensajes', () => {
  expect(assistantQuestionSchema.safeParse(request).success).toBe(true);
  expect(assistantQuestionSchema.safeParse({ ...request, scope: { ...request.scope, owner: 'sin-filtro' } }).success).toBe(false);
  expect(assistantQuestionSchema.safeParse({ ...request, question: 'a'.repeat(801) }).success).toBe(false);
});

test('Responses API recibe solo el agregado y la respuesta adjunta el gráfico original', async () => {
  const previous = process.env['DASHBOARD_ASSISTANT_OPENAI_API_KEY'];
  const previousEnabled = process.env['DASHBOARD_ASSISTANT_ENABLED'];
  process.env['DASHBOARD_ASSISTANT_OPENAI_API_KEY'] = 'test-key';
  try {
    delete process.env['DASHBOARD_ASSISTANT_ENABLED'];
    expect(dashboardAssistantConfigured()).toBe(false);
    expect(await answerDashboardQuestion(request, 'test-account', {
      fetch: async () => { throw new Error('Must not call the provider while paused'); },
      readReport: async () => { throw new Error('Must not read the report while paused'); },
    })).toEqual({ error: 'unavailable' });

    process.env['DASHBOARD_ASSISTANT_ENABLED'] = 'true';
    expect(dashboardAssistantConfigured()).toBe(true);
    const calls: Record<string, unknown>[] = [];
    const fakeFetch = (async (url: string, init: RequestInit) => {
      expect(url).toBe('https://api.openai.com/v1/responses');
      const body = JSON.parse(String(init.body));
      calls.push(body);
      if (calls.length === 1) return Response.json({
        status: 'completed',
        output: [{ type: 'function_call', name: 'leer_metrica_comercial', call_id: 'call_1',
          arguments: JSON.stringify({ metric: 'won_mrr', showChart: true }) }],
      });
      return Response.json({ status: 'completed', output: [{
        type: 'message', content: [{ type: 'output_text', text: '{"answer":"El MRR elegible se registró en noviembre.","destination":null}' }],
      }] });
    }) as typeof fetch;
    const reply = await answerDashboardQuestion(request, 'test-account', {
      fetch: fakeFetch,
      readReport: async (fresh, role) => {
        expect(fresh).toBe(false);
        expect(role).toBe('AE');
        return pulse;
      },
    });
    expect(calls).toHaveLength(2);
    expect(calls[0]?.store).toBe(false);
    expect(calls[1]?.tools).toEqual([]);
    expect(JSON.stringify(calls)).not.toMatch(/Nombre privado|Nota privada|331766554/);
    expect(reply).toEqual({
      answer: 'El MRR elegible se registró en noviembre.',
      destination: 'comercial',
      chart: readAssistantMetric(pulse, request.scope, 'won_mrr')?.chart,
    });
  } finally {
    if (previous === undefined) delete process.env['DASHBOARD_ASSISTANT_OPENAI_API_KEY'];
    else process.env['DASHBOARD_ASSISTANT_OPENAI_API_KEY'] = previous;
    if (previousEnabled === undefined) delete process.env['DASHBOARD_ASSISTANT_ENABLED'];
    else process.env['DASHBOARD_ASSISTANT_ENABLED'] = previousEnabled;
  }
});
