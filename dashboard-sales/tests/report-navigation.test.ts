import { afterEach, expect, test } from 'bun:test';
import { REPORT_VIEWS, reportLoadingMessage, ACTIVE_IMPLEMENTATIONS_HASH, COMMISSIONS_HASH, canShowReport, readReportView, saveReportView, isPulseReportView, pulseSectionForView, WON_SERVICE_HASH } from '../src/lib/report-navigation';
import { isPrimaryCustomerSuccess, canViewCommercialCommissions } from '../src/lib/owner-roles';
const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
afterEach(() => {
  if (original) Object.defineProperty(globalThis, 'sessionStorage', original);
  else Reflect.deleteProperty(globalThis, 'sessionStorage');
});
test('new destinations and existing saved destinations survive a page refresh', () => {
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  }});
  for (const view of ['pipeline', 'perfil-pipeline', 'contactabilidad', 'forecast', 'conversion', 'comercial', 'proyectos', 'comisiones', 'diagnostico'] as const) {
    saveReportView(view);
    expect(readReportView(false, '', 'comercial', true)).toBe(view);
    expect(readReportView(true)).toBe('comercial');
  }
  values.set('adereso_report_view_v1', 'avance-proyectos');
  expect(readReportView()).toBe('proyectos');
  values.set('adereso_report_view_v1', 'removed-or-malformed');
  expect(readReportView()).toBe('comercial');
});
test('unavailable browser storage never blocks navigation or the initial overview', () => {
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, get() { throw Error('blocked'); } });
  expect(() => saveReportView('pipeline')).not.toThrow();
  expect(readReportView()).toBe('comercial');
});
test('the active implementations link opens won projects in either dashboard presentation', () => {
  expect(readReportView(false, ACTIVE_IMPLEMENTATIONS_HASH)).toBe('proyectos');
  expect(readReportView(true, ACTIVE_IMPLEMENTATIONS_HASH)).toBe('proyectos');
  expect(readReportView(true, '#other-section')).toBe('comercial');
});

test('the won service link opens the overview even when won projects was saved', () => {
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    getItem: () => 'proyectos',
  }});
  expect(readReportView(false, '#other-section')).toBe('proyectos');
  expect(readReportView(false, WON_SERVICE_HASH)).toBe('comercial');
  expect(readReportView(true, WON_SERVICE_HASH)).toBe('comercial');
});

test('commission report reuses the authenticated Pulse report and the shared filters', () => {
  expect(isPulseReportView('comisiones')).toBe(true);
  expect(pulseSectionForView('comisiones')).toBe('comisiones');
  expect(readReportView(false, COMMISSIONS_HASH, 'comercial', true)).toBe('comisiones');
  expect(readReportView(true, COMMISSIONS_HASH, 'comercial', true)).toBe('comisiones');
});

test('CS entry opens Clientes instead of a previously selected report, while explicit links win', () => {
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: () => 'pipeline' } });
  expect(readReportView(true, '', 'avance-clientes')).toBe('avance-clientes');
  expect(readReportView(false, '', 'avance-clientes')).toBe('avance-clientes');
  expect(readReportView(false, '', 'comercial')).toBe('pipeline');
  expect(readReportView(true, '', 'comercial')).toBe('comercial');
  expect(readReportView(true, COMMISSIONS_HASH, 'avance-clientes', true)).toBe('comisiones');
  expect(readReportView(true, ACTIVE_IMPLEMENTATIONS_HASH, 'avance-clientes')).toBe('proyectos');
  expect(readReportView(true, WON_SERVICE_HASH, 'avance-clientes')).toBe('comercial');
});

test('only a uniquely matched active owner with primary Customer Success membership qualifies', () => {
  const primary = { email: 'cs@example.test', teams: [{ id: '32616421', primary: true }] };
  const secondary = { email: 'manager@example.test', teams: [{ id: '32616421', primary: false }, { id: '32616415', primary: true }] };
  expect(isPrimaryCustomerSuccess(' CS@example.test ', [primary, secondary])).toBe(true);
  expect(isPrimaryCustomerSuccess(secondary.email, [primary, secondary])).toBe(false);
  expect(isPrimaryCustomerSuccess('missing@example.test', [primary])).toBe(false);
  expect(isPrimaryCustomerSuccess(primary.email, [{ ...primary, archived: true }])).toBe(false);
  expect(isPrimaryCustomerSuccess(primary.email, [primary, primary])).toBe(false);
});

test('noncommercial accounts cannot select commissions by saved view or direct link', () => {
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: () => 'comisiones' } });
  expect(canShowReport('comisiones', false)).toBe(false);
  expect(canShowReport('comisiones', true)).toBe(true);
  expect(canShowReport('avance-clientes', false)).toBe(true);
  expect(readReportView(false, '', 'comercial', false)).toBe('comercial');
  expect(readReportView(false, '', 'comercial', true)).toBe('comisiones');
  expect(readReportView(true, COMMISSIONS_HASH, 'avance-clientes', false)).toBe('avance-clientes');
  expect(readReportView(false, COMMISSIONS_HASH, 'comercial', false)).toBe('comercial');
});

test('commission access uses an exact active corporate owner with primary AE or KAM team', () => {
  const ae = { email: 'ae@example.test', teams: [{ id: '32616415', primary: true }] };
  const kam = { email: 'kam@example.test', teams: [{ id: '58193908', primary: true }] };
  const cs = { email: 'cs@example.test', teams: [{ id: '32616421', primary: true }, { id: '32616415', primary: false }] };
  expect(canViewCommercialCommissions(' AE@example.test ', [ae, kam, cs])).toBe(true);
  expect(canViewCommercialCommissions(kam.email, [ae, kam, cs])).toBe(true);
  expect(canViewCommercialCommissions(cs.email, [ae, kam, cs])).toBe(false);
  expect(canViewCommercialCommissions('unknown@example.test', [ae])).toBe(false);
  expect(canViewCommercialCommissions(ae.email, [{ ...ae, archived: true }])).toBe(false);
  expect(canViewCommercialCommissions(ae.email, [ae, ae])).toBe(false);
});


test('all dashboard destinations have two distinct contextual loading messages and retain real shared Pulse phases', () => {
  const labels = REPORT_VIEWS.flatMap(view => [reportLoadingMessage(view), reportLoadingMessage(view, undefined, 1)]);
  expect(new Set(labels).size).toBe(REPORT_VIEWS.length * 2);
  expect(labels.every(label => label.includes(' · '))).toBe(true);
  expect(reportLoadingMessage('avance-clientes')).toBe('Clientes · Tomándole el pulso a tus cuentas');
  expect(reportLoadingMessage('comisiones', 'Calculando pipeline e indicadores')).toBe('Comisiones · Sacando la calculadora · Calculando pipeline e indicadores');
  expect(reportLoadingMessage('proyectos', 'Revisando MRR y proyectos', 1)).toBe('Proyectos en curso · Poniendo los hitos en fila · Revisando MRR y proyectos');
  expect(reportLoadingMessage('calidad', ' ')).toBe('Calidad comercial · Con lupa, no con bola de cristal');
});
