import { expect, test } from 'bun:test';
import { DEAL_WARNING_STAGE, MARCHA_BLANCA_STAGE, PROJECT_DEVELOPMENT_STAGE } from '../src/lib/commercial-outcomes';
import { COMMERCIAL_PIPELINE, type Props } from '../src/lib/hubspot.server';
import { deliveryOverdue, groupProjectDelivery, projectHealth, projectTimeline } from '../src/lib/project-delivery';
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
  const searches: Array<{ after?: string; filterGroups: unknown }> = [];
  const rows = await readProjectDeliveryRecords(async <T>(path: string, init?: RequestInit) => {
    expect(path).toBe('/crm/v3/objects/deals/search');
    const request = JSON.parse(String(init?.body));
    searches.push(request);
    return (request.after ? { total: 2, results: [raw('2', { dealstage: MARCHA_BLANCA_STAGE })] }
      : { total: 2, results: [raw('1')], paging: { next: { after: '1' } } }) as T;
  });
  expect(searches.map(query => query.after)).toEqual([undefined, '1']);
  expect(searches[0]?.filterGroups).toEqual([{ filters: [
    { propertyName: 'pipeline', operator: 'EQ', value: COMMERCIAL_PIPELINE },
    { propertyName: 'dealstage', operator: 'IN', values: [DEAL_WARNING_STAGE, PROJECT_DEVELOPMENT_STAGE, MARCHA_BLANCA_STAGE] },
  ] }]);
  expect(rows.map(row => row.id)).toEqual(['1', '2']);
  await expect(readProjectDeliveryRecords(async <T>() => ({ total: 2, results: [raw('1')] }) as T)).rejects.toThrow('Faltan negocios');
  expect(() => project('3', { dealstage: '173990327' })).toThrow('fuera de las etapas');
});

test('el recorrido distingue etapa actual, entradas registradas y etapas sin evidencia', () => {
  const warning = project('1', {
    dealstage: DEAL_WARNING_STAGE, hs_v2_date_entered_1278792585: '2026-12-03T01:30:00Z',
    hs_v2_date_entered_171385868: '2026-12-07T15:00:00Z',
  });
  expect(projectTimeline(warning, today).map(({ current, day, pending }) => [current, day, pending])).toEqual([
    [true, '2026-12-02', false], [false, null, true], [false, null, true],
  ]);
  const rollout = project('2', { dealstage: MARCHA_BLANCA_STAGE, hs_v2_date_entered_1086544542: '2026-11-24T16:00:00Z' });
  expect(projectTimeline(rollout, today).map(({ current, day, pending }) => [current, day, pending])).toEqual([
    [false, null, false], [false, '2026-11-24', false], [true, null, false],
  ]);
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
