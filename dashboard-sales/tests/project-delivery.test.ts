import { expect, test } from 'bun:test';
import { DEAL_WARNING_STAGE, MARCHA_BLANCA_STAGE, PROJECT_DEVELOPMENT_STAGE } from '../src/lib/commercial-outcomes';
import { COMMERCIAL_PIPELINE, type Props } from '../src/lib/hubspot.server';
import { deliveryOverdue, developmentHealth, groupProjectDelivery, projectBillingChip, projectHealth, projectStageEntry, PROJECT_TIMELINE_STEPS, type DevelopmentDealSignals } from '../src/lib/project-delivery';
import { readProjectDeliveryRecords, toProjectDeliveryRow } from '../src/lib/project-delivery.server';

const today = '2026-12-03';
const noLabels = new Map<string, Map<string, string>>();
const names = new Map([['10', 'Comercial Uno'], ['23', 'Onboarder Uno']]);
const people = new Map([...names, ['35', 'PM Uno']]);
const raw = (id: string, properties: Props = {}) => ({ id, properties: {
  pipeline: COMMERCIAL_PIPELINE, dealstage: PROJECT_DEVELOPMENT_STAGE, dealname: `Proyecto ${id}`, ...properties,
} });
const project = (id: string, properties?: Props) => toProjectDeliveryRow(raw(id, properties), names, people, noLabels);

test('el reporte pide solo las etapas actuales 6.1, 6.2 y 7 y sigue el cursor hasta el total', async () => {
  const searches: Array<{ after?: string; filterGroups: unknown; properties: string[] }> = [];
  const rows = await readProjectDeliveryRecords(async <T>(path: string, init?: RequestInit) => {
    expect(path).toBe('/crm/v3/objects/deals/search');
    const request = JSON.parse(String(init?.body));
    searches.push(request);
    return (request.after ? { total: 2, results: [raw('2', { dealstage: MARCHA_BLANCA_STAGE })] }
      : { total: 2, results: [raw('1')], paging: { next: { after: '1' } } }) as T;
  });
  expect(searches.map(query => query.after)).toEqual([undefined, '1']);
  expect(searches[0]?.properties).toEqual(expect.arrayContaining([
    'status_cobranza_otf_setup', 'status_cobranzofacturacion', 'folio_factura_setup', 'folio_primera_factura',
  ]));
  expect(searches[0]?.filterGroups).toEqual([{ filters: [
    { propertyName: 'pipeline', operator: 'EQ', value: COMMERCIAL_PIPELINE },
    { propertyName: 'dealstage', operator: 'IN', values: [DEAL_WARNING_STAGE, PROJECT_DEVELOPMENT_STAGE, MARCHA_BLANCA_STAGE] },
  ] }]);
  expect(rows.map(row => row.id)).toEqual(['1', '2']);
  await expect(readProjectDeliveryRecords(async <T>() => ({ total: 2, results: [raw('1')] }) as T)).rejects.toThrow('Faltan negocios');
  expect(() => project('3', { dealstage: '173990327' })).toThrow('fuera de las etapas');
});

test('las entradas de cada etapa respetan la fecha nativa y descartan fechas futuras', () => {
  const warning = project('1', {
    dealstage: DEAL_WARNING_STAGE, hs_v2_date_entered_1278792585: '2026-12-03T01:30:00Z',
    hs_v2_date_entered_171385868: '2026-12-07T15:00:00Z',
  });
  expect(PROJECT_TIMELINE_STEPS.map(step => projectStageEntry(warning, step, today))).toEqual(['2026-12-02', null, null]);
  const rollout = project('2', { dealstage: MARCHA_BLANCA_STAGE, hs_v2_date_entered_1086544542: '2026-11-24T16:00:00Z' });
  expect(PROJECT_TIMELINE_STEPS.map(step => projectStageEntry(rollout, step, today))).toEqual([null, '2026-11-24', null]);
});

test('asignaciones y productos respetan las propiedades y etiquetas de HubSpot', () => {
  const labels = new Map([
    ['pm', new Map([['valor-nativo', 'PM registrado']])],
    ['productos_a_contratar', new Map([['Desk', 'Desk (bolsa conversaciones)']])],
  ]);
  const deal = raw('101', {
    hubspot_owner_id: '10', pm: 'valor-nativo', pm_version_user: '35', csm: 'CSM del deal', onboarder: '23',
    productos_a_contratar: 'Desk;Desk;Paquete histórico', fecha_estimada_de_entrega: '2026-12-15',
    sspp_de_quien_depende_el_proximo_avance: 'cliente', sspp_avance_verificado_y_proximo_hito: 'Validar el flujo',
    sspp_pendientes_de_adereso: 'Preparar la prueba', sspp_pendientes_del_cliente: 'Enviar la matriz',
  });
  expect(toProjectDeliveryRow(deal, names, people, labels, 'CSM principal')).toMatchObject({
    owner: 'Comercial Uno', pm: 'PM registrado', csm: 'CSM principal', csmSource: 'company', onboarder: 'Onboarder Uno',
    products: ['Desk (bolsa conversaciones)', 'Paquete histórico'], targetDelivery: '2026-12-15', nextParty: 'Cliente',
    advanceAndMilestone: 'Validar el flujo', aderesoPending: 'Preparar la prueba', customerPending: 'Enviar la matriz',
  });
  expect(project('102', { pm_version_user: '35', csm: 'CSM del deal' })).toMatchObject({ pm: 'PM Uno', csmSource: 'deal', onboarder: null });
  expect(project('103', { onboarder: '45453' }).onboarder).toBe('Asignado · nombre sin resolver');
});

test('proyectos conserva por separado las etiquetas de facturación nativas de Setup y MRR', () => {
  const labels = new Map([
    ['status_cobranzofacturacion', new Map([['5. Pago recibido', '3. Pago recibido']])],
  ]);
  const deal = raw('104', {
    status_cobranza_otf_setup: 'Pago recibido (Setup completo)', status_cobranzofacturacion: '5. Pago recibido',
    folio_factura_setup: 'F-11',
  });
  expect(toProjectDeliveryRow(deal, names, people, labels)).toMatchObject({
    setupBillingStatus: 'Pago recibido (Setup completo)', mrrBillingStatus: '3. Pago recibido',
  });
  expect(project('105', { folio_primera_factura: 'F-12' })).toMatchObject({
    setupBillingStatus: null, mrrBillingStatus: 'Folio registrado',
  });
});

test('los chips separan el pago completo del parcial, de la factura y de otros cobros', () => {
  expect(projectBillingChip('Pago recibido (Setup completo)')).toEqual({ label: 'Pago recibido', tone: 'paid' });
  expect(projectBillingChip('Pagado MRR anticipado')).toEqual({ label: 'Pagado anticipado', tone: 'paid' });
  expect(projectBillingChip('3.1 Pago parcial recibido')).toEqual({ label: 'Pago parcial recibido', tone: 'pending' });
  expect(projectBillingChip('2. Factura enviada (MRR)')).toEqual({ label: 'Factura enviada', tone: 'sent' });
  expect(projectBillingChip('Folio registrado')).toEqual({ label: 'Folio registrado', tone: 'sent' });
  expect(projectBillingChip('Factura pagada (Otros OTF)')).toEqual({ label: 'Factura pagada · otros OTF', tone: 'neutral' });
  expect(projectBillingChip('Sin setup')).toEqual({ label: 'Sin setup', tone: 'neutral' });
  expect(projectBillingChip(null)).toEqual({ label: 'Sin registro', tone: 'neutral' });
});

test('la fecha de entrega precargada no acredita el inicio; el riesgo usa el estado y los hitos pertinentes', () => {
  const blocked = project('1', { sspp_estado_del_avance: 'bloqueado', sspp_fecha_de_salida_a_produccion_en_riesgo: 'false' });
  const risk = project('2', { sspp_fecha_de_salida_a_produccion_en_riesgo: 'true', fecha_estimada_de_entrega: '2026-12-20' });
  const overdue = project('3', { fecha_estimada_de_entrega: '2026-12-01', entrega_a_cliente: '2026-12-01' });
  const serviceStarted = project('4', { fecha_estimada_de_entrega: '2026-12-01', inicio_del_servicio: today, sspp_fecha_de_salida_a_produccion_en_riesgo: 'false' });
  const unknown = project('5', { fecha_estimada_de_entrega: today, sspp_estado_del_avance: 'en_validacion' });
  expect(deliveryOverdue(serviceStarted, today)).toBe(false);
  expect(deliveryOverdue({ ...overdue, stage: MARCHA_BLANCA_STAGE }, today)).toBe(false);
  expect(projectHealth(unknown, today)).toBe('unreviewed');
  const groups = groupProjectDelivery([risk, unknown, overdue, serviceStarted, blocked], today);
  expect(Object.values(groups).map(group => group.map(item => item.id))).toEqual([['1'], ['3', '2'], ['4'], ['5']]);
});

test('Desarrollo conserva los motivos registrados y solo marca sin riesgo con una evaluación explícita', () => {
  const signals: DevelopmentDealSignals = {
    ...project('1', { fecha_estimada_de_entrega: today }), viability: null, viabilityReason: null,
    projectStatus: null, warningReasons: ['Kick off pendiente'], delayReason: null,
  };
  expect(developmentHealth(null, today)).toBe('unreviewed');
  expect(developmentHealth(signals, today)).toBe('unreviewed');
  expect(developmentHealth({ ...signals, launchRisk: false }, today)).toBe('clear');
  expect(developmentHealth({ ...signals, launchRisk: false, blocker: 'Pendiente de validación' }, today)).toBe('unreviewed');
  expect(developmentHealth({ ...signals, viability: 'Viable On track' }, today)).toBe('clear');
  expect(developmentHealth({ ...signals, viability: 'Replanificación requerida' }, today)).toBe('risk');
  expect(developmentHealth({ ...signals, viability: 'Viable On track', targetDelivery: '2026-12-01' }, today)).toBe('risk');
  expect(developmentHealth({ ...signals, viability: 'Bloqueada', launchRisk: false }, today)).toBe('blocked');
  expect(developmentHealth({ ...signals, advanceStatus: 'bloqueado', viability: 'Viable On track' }, today)).toBe('blocked');
});
