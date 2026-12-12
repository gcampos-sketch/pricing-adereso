import { segmentOf } from './deal-segment';
import { DEAL_WARNING_STAGE, DEVELOPMENT_STAGES, MARCHA_BLANCA_STAGE, PROJECT_DEVELOPMENT_STAGE } from './commercial-outcomes';
import {
  COMMERCIAL_PIPELINE, gateway, getCached, getOwners, getPropertyOptionLabels, invalidateCache,
  readCompleteCommercialRecords, TTL_DEALS, type RawDeal,
} from './hubspot.server';
import { readDealContactSummaries, readProjectCompanyCsms } from './onboarding-deals.server';
import { DEAL_PORTAL_PROPERTIES, dealPortalStatus, onboardingBillingStatus } from './onboarding-deals';
import { DEAL_CONTACT_PROPERTIES } from './warning-deals';
import { roleOwnerIds, type RoleFilter } from './owner-roles';
import { pipelineLocalDay } from './pipeline-cohorts';
import { PROJECT_ADVANCE_LABEL, PROJECT_DELIVERY_STAGES, PROJECT_NEXT_PARTIES, PROJECT_VIABILITY_FIELD, PROJECT_VIABILITY_REASON_FIELD, type DevelopmentDealSignals, type ProjectAdvance, type ProjectDeliveryReport, type ProjectDeliveryRow, type ProjectDeliveryStage } from './project-delivery';
import { PORTAL_ID } from './pulse.server';
import { calendarDate } from './service-overview';

const CACHE = 'project-delivery/v3';
export const deliveryOptions = ['pm', 'csm', 'onboarder', 'productos_a_contratar', 'status_cobranza_otf_setup', 'status_cobranzofacturacion'] as const;
const propertiesForAdvance = [
  'fecha_estimada_de_entrega', 'inicio_del_servicio',
  'sspp_estado_del_avance', 'sspp_avance_verificado_y_proximo_hito', 'sspp_fecha_de_salida_a_produccion_en_riesgo',
  'sspp_motivo_del_riesgo_o_bloqueo', 'sspp_de_quien_depende_el_proximo_avance',
] as const;
const developmentOptionFields = [
  PROJECT_VIABILITY_FIELD, 'status_proyecto', 'motivo_deal_warning',
  'status_cobranza_otf_setup', 'status_cobranzofacturacion', 'alerta_finanazas_negocio', 'estado_setup_en_control_financiero',
] as const;
const entry = (stage: string) => `hs_v2_date_entered_${stage}`;
export const deliveryProperties = [
  'dealname', 'pipeline', 'dealstage', 'hubspot_owner_id', 'dealtype', 'fuente_de_creacion', 'negocio_inbound',
  ...deliveryOptions, 'folio_factura_setup', 'folio_primera_factura',
  'pm_version_user', 'fecha_kickoff', 'entrega_a_cliente', ...propertiesForAdvance,
  ...PROJECT_DELIVERY_STAGES.map(entry), 'adobo_etapa_actual_portal_cliente', 'etapa_onboarding',
  'sspp_pendientes_de_adereso', 'sspp_pendientes_del_cliente',
];

export function readProjectDeliveryRecords(request = gateway): Promise<RawDeal[]> {
  return readCompleteCommercialRecords(deliveryProperties, request, PROJECT_DELIVERY_STAGES);
}

function assignment(value: string | null, people: Map<string, string>) {
  if (!value) return null;
  return /^\d+$/.test(value) ? people.get(value) ?? 'Asignado · nombre sin resolver' : value;
}

export function toProjectDeliveryRow(
  { id, properties: p }: RawDeal,
  owners: Map<string, string>,
  people: Map<string, string>,
  labels: Map<string, Map<string, string>>,
  companyCsm?: string,
): ProjectDeliveryRow {
  const stage = p['dealstage'] as ProjectDeliveryStage;
  if (p['pipeline'] !== COMMERCIAL_PIPELINE || !PROJECT_DELIVERY_STAGES.includes(stage) || !/^\d+$/.test(id)) {
    throw Error('HubSpot devolvió un negocio fuera de las etapas de implementación.');
  }
  return { ...projectFields({ id, properties: p }, owners, people, labels, companyCsm), stage };
}

function projectAdvance(properties: RawDeal['properties']) {
  const text = (key: string) => properties[key]?.trim() || null;
  const advance = text('sspp_estado_del_avance');
  const risk = text('sspp_fecha_de_salida_a_produccion_en_riesgo');
  return {
    targetDelivery: calendarDate(text('fecha_estimada_de_entrega')) || null,
    serviceStart: calendarDate(text('inicio_del_servicio')) || null,
    advanceStatus: advance && Object.hasOwn(PROJECT_ADVANCE_LABEL, advance) ? advance as ProjectAdvance : null,
    advanceAndMilestone: text('sspp_avance_verificado_y_proximo_hito'),
    launchRisk: risk === 'true' ? true : risk === 'false' ? false : null,
    blocker: text('sspp_motivo_del_riesgo_o_bloqueo'),
    nextParty: PROJECT_NEXT_PARTIES.get(text('sspp_de_quien_depende_el_proximo_avance') ?? '') ?? null,
  };
}

async function readDevelopmentRecords(ids: string[], fields: readonly string[]) {
  const batch = await gateway<{ status?: string; results: RawDeal[]; errors?: unknown[]; numErrors?: number }>(
    '/crm/v3/objects/deals/batch/read', {
      method: 'POST',
      body: JSON.stringify({ inputs: ids.map(id => ({ id })), properties: ['pipeline', 'dealstage', ...fields] }),
    },
  );
  if ((batch.status && batch.status !== 'COMPLETE') || batch.errors?.length || batch.numErrors) {
    throw new Error('La lectura de los detalles de Desarrollo quedó incompleta.');
  }
  const allowed = new Set(ids);
  const seen = new Set<string>();
  return batch.results.flatMap(record => {
    const { id, properties } = record;
    if (!allowed.has(id) || seen.has(id)) throw new Error('HubSpot devolvió un negocio inesperado.');
    seen.add(id);
    const stage = DEVELOPMENT_STAGES.find(value => value === properties['dealstage']);
    return properties['pipeline'] === COMMERCIAL_PIPELINE && stage ? [{ record, stage }] : [];
  });
}

export async function readDevelopmentDealContact(ids: string[]) {
  const records = await readDevelopmentRecords(ids, DEAL_CONTACT_PROPERTIES);
  return readDealContactSummaries(records.map(({ record }) => record));
}

export async function readDevelopmentDealSignals(ids: string[]): Promise<Record<string, DevelopmentDealSignals | null>> {
  const [records, ...options] = await Promise.all([
    readDevelopmentRecords(ids, [
      ...propertiesForAdvance, ...developmentOptionFields, PROJECT_VIABILITY_REASON_FIELD, 'motivo_de_retraso',
      'hs_mrr', 'otf', 'deal_currency_code', 'folio_factura_setup', 'folio_primera_factura', ...DEAL_PORTAL_PROPERTIES,
    ]),
    ...developmentOptionFields.map(field => getPropertyOptionLabels(field).catch(() => new Map<string, string>())),
  ]);
  const [viabilityLabels, statusLabels, warningLabels, setupLabels, mrrLabels, financeLabels, controlLabels] = options;
  const results: Record<string, DevelopmentDealSignals | null> = Object.fromEntries(ids.map(id => [id, null]));
  for (const { record: { id, properties }, stage } of records) {
    const display = (field: string, labels: Map<string, string> | undefined) => {
      const value = properties[field]?.trim();
      return value ? labels?.get(value) || value : null;
    };
    const choices = (field: string, labels: Map<string, string> | undefined) => [...new Set(
      (properties[field] ?? '').split(';').map(value => value.trim()).filter(Boolean).map(value => labels?.get(value) || value),
    )];
    const amount = (field: string) => {
      const value = properties[field]?.trim();
      return value && Number.isFinite(Number(value)) ? Number(value) : null;
    };
    results[id] = {
      ...projectAdvance(properties), stage, portal: dealPortalStatus(properties),
      viability: display(PROJECT_VIABILITY_FIELD, viabilityLabels),
      viabilityReason: properties[PROJECT_VIABILITY_REASON_FIELD]?.trim() || null,
      projectStatus: display('status_proyecto', statusLabels),
      warningReasons: choices('motivo_deal_warning', warningLabels),
      billing: {
        setup: amount('otf'), mrr: amount('hs_mrr'), currency: properties['deal_currency_code']?.trim() || null,
        setupBillingStatus: onboardingBillingStatus(display('status_cobranza_otf_setup', setupLabels), properties['folio_factura_setup']),
        mrrBillingStatus: onboardingBillingStatus(display('status_cobranzofacturacion', mrrLabels), properties['folio_primera_factura']),
        financeAlerts: choices('alerta_finanazas_negocio', financeLabels),
        finance: display('estado_setup_en_control_financiero', controlLabels),
      },
      delayReason: properties['motivo_de_retraso']?.trim() || null,
    };
  }
  return results;
}

export function projectFields(
  { id, properties: p }: RawDeal,
  owners: Map<string, string>,
  people: Map<string, string>,
  labels: Map<string, Map<string, string>>,
  companyCsm?: string,
): Omit<ProjectDeliveryRow, 'stage'> {
  const text = (key: string) => p[key]?.trim() || null;
  const label = (key: string, value = text(key)) => value ? labels.get(key)?.get(value) ?? value : null;
  const date = (key: string) => calendarDate(text(key)) || null;
  const stageDay = (value: string) => pipelineLocalDay(p[entry(value)] ?? '') || null;
  const csm = assignment(companyCsm || label('csm'), people);
  const products = (text('productos_a_contratar') ?? '').split(';').map(value => label('productos_a_contratar', value.trim()));
  return {
    id, name: text('dealname') ?? `Negocio ${id}`,
    url: `https://app.hubspot.com/contacts/${PORTAL_ID}/record/0-3/${id}`,
    ownerId: text('hubspot_owner_id') ?? '', owner: owners.get(text('hubspot_owner_id') ?? '') ?? null,
    segment: segmentOf(p), warningEntry: stageDay(DEAL_WARNING_STAGE), developmentEntry: stageDay(PROJECT_DEVELOPMENT_STAGE),
    rolloutEntry: stageDay(MARCHA_BLANCA_STAGE),
    ...projectAdvance(p),
    kickoff: date('fecha_kickoff'), recordedDelivery: date('entrega_a_cliente'),
    pm: assignment(label('pm') ?? text('pm_version_user'), people),
    csm, csmSource: csm ? companyCsm ? 'company' : 'deal' : null,
    onboarder: assignment(label('onboarder'), people), products: [...new Set(products.filter((item): item is string => Boolean(item)))],
    setupBillingStatus: onboardingBillingStatus(label('status_cobranza_otf_setup'), p['folio_factura_setup']),
    mrrBillingStatus: onboardingBillingStatus(label('status_cobranzofacturacion'), p['folio_primera_factura']),
    portalStep: text('adobo_etapa_actual_portal_cliente'), onboardingStep: text('etapa_onboarding'),
    aderesoPending: text('sspp_pendientes_de_adereso'), customerPending: text('sspp_pendientes_del_cliente'),
  };
}

export async function readProjectDelivery(role: RoleFilter, fresh = false): Promise<ProjectDeliveryReport> {
  if (fresh) invalidateCache(CACHE);
  const report = await getCached(CACHE, TTL_DEALS, async () => {
    const [records, owners, optionLabels] = await Promise.all([
      readProjectDeliveryRecords(), getOwners(),
      Promise.all(deliveryOptions.map(async key => [key, await getPropertyOptionLabels(key).catch(() => new Map<string, string>())] as const)),
    ]);
    const companyCsms = await readProjectCompanyCsms(records.map(record => record.id)).catch(() => new Map<string, string>());
    const names = new Map<string, string>();
    const users = new Map<string, string>();
    for (const owner of owners) {
      const name = `${owner.firstName ?? ''} ${owner.lastName ?? ''}`.trim();
      if (!name) continue;
      names.set(String(owner.id), name);
      if (owner.userId != null) users.set(String(owner.userId), name);
    }
    const people = new Map([...names, ...users]);
    const labels = new Map<string, Map<string, string>>(optionLabels);
    return { readAt: new Date().toISOString(), rows: records.map(row => toProjectDeliveryRow(row, names, people, labels, companyCsms.get(row.id))) };
  });
  const owners = roleOwnerIds(role);
  return owners ? { ...report, rows: report.rows.filter(row => owners.has(row.ownerId)) } : report;
}
