import { expect, test } from 'bun:test';
import { CLIENT_PROGRESS_STAGES, matchesProgressView, matchesProjectStage, portfolioMrr, SERVICE_STARTED } from '../src/lib/client-progress';

test('Proyectos en curso excluye Piloto y Servicio iniciado incluso con filtro explícito', () => {
  const codes = (filter: string) => CLIENT_PROGRESS_STAGES
    .filter(step => matchesProjectStage(step.id, filter)).map(step => step.code);
  expect(codes('')).toEqual(['6', '6.1', '6.2', '7']);
  expect(codes(SERVICE_STARTED)).toEqual([]);
  expect(codes(CLIENT_PROGRESS_STAGES[3].id)).toEqual([]);
  expect(CLIENT_PROGRESS_STAGES.filter(step => matchesProgressView(step.id,'companies')).map(step => step.code)).toEqual(['8']);
  expect(codes(CLIENT_PROGRESS_STAGES[2].id)).toEqual(['6.2']);
});

test('El MRR solo cuenta pendientes de la cartera filtrada una vez por negocio', () => {
  const active = { id: '1', stage: CLIENT_PROGRESS_STAGES[2].id };
  const started = { id: '2', stage: SERVICE_STARTED };
  const pending = [active, active, started, { id: '3' }].map(row => ({ id: row.id, mrr: 250 }));
  expect(portfolioMrr([active, started], pending)).toBe(250);
  expect(portfolioMrr([started, { id: '3', stage: CLIENT_PROGRESS_STAGES[3].id }], pending)).toBe(0);
});
