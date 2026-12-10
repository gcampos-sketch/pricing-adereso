import { z } from 'zod';
import {
  assistantDestinations, assistantFilters, assistantMetrics, assistantPeriod,
  type AssistantQuestion, type AssistantResult,
} from './dashboard-assistant';
import { readAssistantMetric } from './dashboard-assistant-metrics';
import { readPulseReport } from './pulse-loader.server';

const endpoint = 'https://api.openai.com/v1/responses';
const metricTool = {
  type: 'function',
  name: 'leer_metrica_comercial',
  description: 'Lee un agregado oficial con los filtros activos. won_mrr: MRR elegible para la cuota por mes, sin OTF. closed_deals: conteos de ganados y perdidos por mes por fecha de cierre. open_pipeline: conteo abierto por etapa, foto actual sin filtro de período.',
  strict: true,
  parameters: {
    type: 'object',
    properties: {
      metric: { type: 'string', enum: assistantMetrics },
      showChart: { type: 'boolean', description: 'Actívalo cuando el usuario pide un gráfico o una comparación visual.' },
    },
    required: ['metric', 'showChart'],
    additionalProperties: false,
  },
};
const outputFormat = {
  type: 'json_schema',
  name: 'dashboard_answer',
  strict: true,
  schema: {
    type: 'object',
    properties: {
      answer: { type: 'string' },
      destination: { enum: [...Object.keys(assistantDestinations), null] },
    },
    required: ['answer', 'destination'],
    additionalProperties: false,
  },
};
const instructions = [
  'Eres el asistente en español del Dashboard Comercial de Adereso. Responde en texto plano, en 2 a 4 frases.',
  'Para preguntas de cifras usa la herramienta con los filtros activos. Solo usa cifras del resultado actual, nunca del historial de chat ni de la pregunta.',
  'Si falta cobertura o se piden otros filtros, negocios individuales o métricas fuera de alcance, dilo y orienta al usuario al reporte disponible. No inventes totales ni datos.',
  'La aplicación dibuja el gráfico con las cifras oficiales cuando showChart es true. Si hay datos, menciona la base de fecha y el alcance pertinente.',
  'Selecciona un destino solo cuando ayude. El Hub crea el botón. No generes enlaces ni instrucciones que ejecuten acciones.',
  `Destinos permitidos: ${JSON.stringify(assistantDestinations)}.`,
].join(' ');

const textOutput = z.object({
  type: z.literal('message'),
  content: z.array(z.object({ type: z.string(), text: z.string().optional() })),
});
const toolCall = z.object({
  type: z.literal('function_call'),
  name: z.literal(metricTool.name),
  call_id: z.string(),
  arguments: z.string(),
});
const toolArguments = z.object({ metric: z.enum(assistantMetrics), showChart: z.boolean() });
const finalAnswer = z.object({
  answer: z.string().trim().min(1).max(1600),
  destination: z.enum(Object.keys(assistantDestinations) as (keyof typeof assistantDestinations)[]).nullable(),
});
const responseSchema = z.object({
  status: z.literal('completed'),
  output: z.array(z.object({ type: z.string() }).passthrough()),
});

const usageByUser = new Map<string, { started: number; count: number; busy: boolean }>();

function keyForAssistant() {
  if (process.env['DASHBOARD_ASSISTANT_ENABLED'] !== 'true') return undefined;
  return process.env['DASHBOARD_ASSISTANT_OPENAI_API_KEY']?.trim();
}

export function dashboardAssistantConfigured() {
  return Boolean(keyForAssistant());
}

type AssistantDependencies = {
  fetch: typeof fetch;
  readReport: typeof readPulseReport;
};

export async function answerDashboardQuestion(
  request: AssistantQuestion,
  userId: string,
  dependencies: AssistantDependencies = { fetch, readReport: readPulseReport },
): Promise<AssistantResult> {
  const key = keyForAssistant();
  if (!key) return { error: 'unavailable' };
  const now = Date.now();
  for (const [id, window] of usageByUser) {
    if (!window.busy && now - window.started >= 60_000) usageByUser.delete(id);
  }
  const window = usageByUser.get(userId) ?? { started: now, count: 0, busy: false };
  if (window.busy || window.count >= 8) return { error: 'busy' };
  window.count++;
  window.busy = true;
  usageByUser.set(userId, window);

  try {
    const { scope, history, question } = request;
    const input: Record<string, unknown>[] = [
      ...history.flatMap(turn => [
        { role: 'user', content: turn.question },
        { role: 'assistant', content: turn.answer },
      ]),
      { role: 'user', content: question },
    ];
    const model = process.env['DASHBOARD_ASSISTANT_OPENAI_MODEL']?.trim() || 'gpt-6.1-terra';
    const send = async (canReadMetric: boolean) => {
      const response = await dependencies.fetch(endpoint, {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15_000),
        body: JSON.stringify({
          model,
          store: false,
          max_output_tokens: 600,
          reasoning: { effort: 'none' },
          instructions: `${instructions} Filtros activos: ${assistantPeriod(scope)} · ${assistantFilters(scope)}.`,
          input,
          text: { format: outputFormat },
          tools: canReadMetric ? [metricTool] : [],
          parallel_tool_calls: false,
        }),
      });
      if (!response.ok) {
        console.warn('Dashboard assistant provider status:', response.status);
        throw new Error('Assistant provider failed');
      }
      return responseSchema.parse(await response.json()).output;
    };

    let output = await send(true);
    let evidence: ReturnType<typeof readAssistantMetric>;
    let showChart = false;
    const requests = output.filter(item => item.type === 'function_call');
    if (requests.length) {
      if (requests.length !== 1) return { error: 'failed' };
      const call = toolCall.parse(requests[0]);
      const args = toolArguments.parse(JSON.parse(call.arguments));
      const report = await dependencies.readReport(false, scope.role === 'all' ? undefined : scope.role);
      evidence = readAssistantMetric(report, scope, args.metric);
      showChart = args.showChart;
      input.push(...output, {
        type: 'function_call_output',
        call_id: call.call_id,
        output: JSON.stringify(evidence?.chart ?? { status: 'sin cobertura para los filtros activos' }),
      });
      output = await send(false);
    }

    const message = textOutput.parse(output.find(item => item.type === 'message'));
    const content = message.content.find(part => part.type === 'output_text')?.text;
    if (!content) return { error: 'failed' };
    const answer = finalAnswer.parse(JSON.parse(content));
    const destination = answer.destination ?? evidence?.destination;
    const result: AssistantResult = { answer: answer.answer };
    if (destination) result.destination = destination;
    if (evidence) {
      const { chart } = evidence;
      if (showChart) result.chart = chart;
      else result.source = { scope: chart.scope, generatedAt: chart.generatedAt };
    }
    return result;
  } catch {
    return { error: 'failed' };
  } finally {
    window.busy = false;
  }
}
