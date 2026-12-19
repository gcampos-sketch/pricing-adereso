import { analysisFields, companyFields, diioSummary, kpiFields, DIIO_USE_CASES } from './diio-use-cases';
import { deliveryOptions, deliveryProperties, projectFields } from './project-delivery.server';
import { PROJECT_VIABILITY_FIELD as VIABILITY, PROJECT_VIABILITY_REASON_FIELD as VIABILITY_REASON } from './project-delivery';
import { PORTAL_ID } from './pulse.server';
import {
  COMMERCIAL_PIPELINE, gateway, getCached, getOwners, getPropertyOptionLabels, invalidateCache, readCompleteCommercialRecords, TTL_DEALS, TTL_SLOW,
  type Props, type RawDeal,
} from './hubspot.server';
import { readExactDealCompanyAssociations } from './customer-directory.server';
import { pipelineLocalDay } from './pipeline-cohorts';
import { calendarDate } from './service-overview';
import {
  SERVICE_STARTED, CLIENT_PROGRESS_STAGE_IDS, selectProjectCompany, stageEntryProperty,
  type ClientProgressProject, type ClientProgressReport, type ClientProgressStage,
} from './client-progress';

export { PORTAL_ID };
const ONBOARDING = 'diio_resultado_onboarding';
const ONBOARDING_SUMMARY = 'diio_detalle_onboarding';
const INCIDENT = 'diio_incidencia_critica';
const INCIDENT_REASON = 'diio_ultimo_motivo_incidencia_critica';

const productField = 'productos_a_contratar';
const channelField = 'canales_a_conectar';
const companyChannelField = 'canales_conectados';
const planField = 'plan_de_bot';

const dealOpportunity = {
  diio__salud_de_la_oportunidad: 'Salud de la negociación',
  diio__probabilidad_de_cierre: 'Probabilidad de cierre',
  diio__forecast_de_la_oportunidad: 'Forecast',
  diio__fecha_estimada_de_cierre: 'Cierre estimado',
  diio__riesgos_de_la_oportunidad: 'Riesgos',
  diio__pendientes_de_la_oportunidad: 'Pendientes',
  diio__resumen_de_la_oportunidad: 'Resumen',
};
const adoboFields = {
  adobo_salud_empresa: 'Salud empresa',
  adobo_tendencia_salud: 'Tendencia salud',
  adobo_nivel_de_riesgo: 'Nivel de riesgo',
  adobo_motivos_de_riesgo: 'Motivos de riesgo',
  adobo_motivo_cambio_salud_empresa: 'Motivo del último cambio de salud',
  adobo_accion_recomendada: 'Acción recomendada',
  adobo_ultima_actualizacion: 'Última actualización',
};
const companyOpportunity = {
  diio__salud_de_la_cuenta_estado: 'Salud de la cuenta',
  diio__tendencia_de_salud: 'Tendencia',
  diio__probabilidad_de_retencion: 'Probabilidad de retención',
  diio__potencial_de_expansion: 'Potencial de expansión',
  diio__riesgos_criticos_abiertos: 'Riesgos críticos abiertos',
  diio__dias_con_riesgo_abierto: 'Días con riesgo abierto',
  diio__pendientes_vencidos_de_adereso: 'Vencidos de Adereso',
  diio__pendientes_vencidos_del_cliente: 'Vencidos del cliente',
  diio__ultima_actualizacion: 'Actualización de Diio',
  diio__resumen_de_la_relacion: 'Resumen de la relación',
};

function opportunityFields(props: Props, schema: Record<string,string>) {
  return Object.entries(schema).flatMap(([key,label]) => {
    const raw = field(props,key);
    if (!raw) return [];
    if (key === 'adobo_salud_empresa') {
      const score = Number(raw);
      if (!Number.isFinite(score) || score < 0 || score > 100) return [];
      return [{label,value:score.toLocaleString('es-CL',{maximumFractionDigits:1})+'/100'}];
    }
    let value = raw;
    if (key === 'diio__fecha_estimada_de_cierre' || key === 'diio__ultima_actualizacion' || key === 'adobo_ultima_actualizacion') {
      const date = new Date(/^\d{13}$/.test(raw) ? Number(raw) : raw);
      if (!Number.isFinite(date.valueOf())) return [];
      const onlyDay = key === 'diio__fecha_estimada_de_cierre' || raw.length === 10;
      value = new Intl.DateTimeFormat('es-CL', onlyDay
        ? { dateStyle:'medium', timeZone:'UTC' }
        : { dateStyle:'medium', timeStyle:'short', timeZone:'America/Coyhaique' }).format(date);
    }
    if (key.startsWith('diio__salud_')) {
      const labels = new Map([['green','Sana'],['yellow','Requiere atención'],['red','Crítica']]);
      value = labels.get(raw.toLowerCase()) ?? raw;
    }
    return [{label,value}];
  });
}

const dealProperties = [...new Set([
  ...Object.keys(dealOpportunity), ...deliveryProperties, ...analysisFields, 'estado_del_traspaso_a_cs', 'status_proyecto', 'motivo_del_score_de_implementacion',
  'dealname', 'dealstage', 'pipeline', 'hubspot_owner_id', VIABILITY, VIABILITY_REASON, ONBOARDING,
  ONBOARDING_SUMMARY, 'pm', 'pm_version_user', 'fecha_kickoff', 'fecha_estimada_de_entrega',
  productField, channelField, planField, ...CLIENT_PROGRESS_STAGE_IDS.map(stageEntryProperty),
])];

function optionLabels(object: 'deals' | 'companies', property: string) {
  return getCached(`client-progress-options:${object}:${property}`, TTL_SLOW, async () => {
    const schema = await gateway<{ options: { label: string; value: string }[] }>(
      `/crm/v3/properties/${object}/${property}`,
    );
    return new Map(schema.options.map(option => [option.value, option.label]));
  });
}

function field(properties: Props, key: string, labels?: Map<string, string>) {
  const value = properties[key]?.trim();
  return value ? labels?.get(value) ?? value : null;
}

function selectedLabels(raw: string | null | undefined, labels: ReadonlyMap<string, string>) {
  const options = (raw ?? '').split(';').map(value => value.trim()).filter(Boolean);
  return [...new Set(options.map(value => labels.get(value) ?? value))];
}

function companyMetric(properties: Props, key: string) {
  const value = field(properties, key);
  const number = value === null ? NaN : Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

async function readCompanies(ids: string[]) {
  const companies: RawDeal[] = [];
  for (let offset = 0; offset < ids.length; offset += 100) {
    const batch = ids.slice(offset, offset + 100);
    const page = await gateway<{ results: RawDeal[]; errors?: unknown[]; numErrors?: number }>(
      '/crm/v3/objects/companies/batch/read', {
        method: 'POST',
        body: JSON.stringify({
          properties: [...Object.keys(adoboFields), ...Object.keys(companyOpportunity), 'name', 'csm', 'salud', 'numberofemployees', 'mrr_neto', companyChannelField, ...Object.keys(companyFields)],
          inputs: batch.map(id => ({ id })),
        }),
      },
    );
    const received = new Set(page.results.map(company => company.id));
    if (page.errors?.length || page.numErrors || batch.some(id => !received.has(id))) {
      throw Error('HubSpot devolvió una lectura incompleta de las empresas.');
    }
    companies.push(...page.results);
  }
  return companies;
}

type History = Record<string, {value: string; timestamp: string}[]>;
const startFields = ['fecha_estimada_de_entrega','status_proyecto','dealstage','score_de_salud_de_implementacion',VIABILITY,'on_track',
  'sspp_fecha_de_salida_a_produccion_en_riesgo','sspp_estado_del_avance','estado_del_traspaso_a_cs'];

export function atServiceStart(h: History) {
  const first = (h['dealstage'] ?? []).filter(v => v.value === SERVICE_STARTED && Number.isFinite(Date.parse(v.timestamp)))
    .sort((a,b) => Date.parse(a.timestamp)-Date.parse(b.timestamp))[0];
  if (!first) return {};
  const at = Date.parse(first.timestamp);
  const last = (key: string) => (h[key] ?? []).filter(v => Date.parse(v.timestamp) <= at)
    .sort((a,b) => Date.parse(b.timestamp)-Date.parse(a.timestamp))[0]?.value?.trim();
  const raw = last('score_de_salud_de_implementacion');
  const viability = last(VIABILITY);
  const track = last('on_track');
  const day = pipelineLocalDay(first.timestamp);
  const target = last('fecha_estimada_de_entrega')?.slice(0,10);
  const deadline = target && /^\d{4}-\d{2}-\d{2}$/.test(target) && day
    ? (day > target ? 'Inicio posterior a la fecha prevista' : 'Inicio dentro de la fecha prevista') : null;
  const startHealth = raw && Number(raw) >= 0 && Number(raw) <= 100 ? raw + '/100'
    : last('sspp_estado_del_avance') === 'bloqueado' || viability === 'Bloqueada' ? 'Bloqueada'
    : last('sspp_fecha_de_salida_a_produccion_en_riesgo') === 'true' || track === 'false' || viability === 'En riesgo' ? 'En riesgo'
    : viability && viability !== 'No aplica' ? viability : track === 'true' ? 'En plazo'
    : last('status_proyecto') === '4. No requiere desarrollo' ? 'Sin desarrollo' : deadline;
  return { startDay: pipelineLocalDay(first.timestamp) || null, startHealth,
    startHandoff: last('estado_del_traspaso_a_cs') || null };
}

async function readStartHistory(projects: ClientProgressProject[]) {
  const delivered = projects.filter(p => p.stage === SERVICE_STARTED);
  // Use the native stage entry even when a history batch is unavailable.
  for (const p of delivered) p.startDay = p.entries[SERVICE_STARTED] || null;
  async function read(batch: ClientProgressProject[], retry = true): Promise<void> {
    const response = await gateway<{results?:{id:string;propertiesWithHistory?:History}[]}>(
      '/crm/v3/objects/deals/batch/read', { method:'POST', body:JSON.stringify({
        inputs:batch.map(({id})=>({id})), properties:[], propertiesWithHistory:startFields
      }) }).catch(() => null);
    const histories = new Map((response?.results ?? []).map(item => [item.id,item.propertiesWithHistory]));
    const missing: ClientProgressProject[] = [];
    for (const p of batch) {
      const history = histories.get(p.id);
      if (!history?.['dealstage']?.some(v => v.value === SERVICE_STARTED)) {
        missing.push(p);
        continue;
      }
      Object.assign(p, atServiceStart(history));
    }
    if (!missing.length) return;
    if (!retry) {
      console.warn('[client-progress] stage 8 history unavailable', missing.length);
      return;
    }
    for (let i=0;i<missing.length;i+=10) await read(missing.slice(i,i+10), false);
  }
  // Limit requests with history to 50, and cap concurrent batches.
  for (let i=0;i<delivered.length;i+=150) {
    const group = delivered.slice(i,i+150);
    await Promise.all([0,50,100].filter(n=>n<group.length).map(n=>read(group.slice(n,n+50))));
  }
}

const CACHE = 'client-progress/v12';

export function readClientProgress(fresh = false): Promise<ClientProgressReport> {
  if (fresh) invalidateCache(CACHE);
  return getCached(CACHE, TTL_DEALS, async () => {
    const [
      deals, owners, viabilityLabels, onboardingLabels, incidentLabels, pmLabels, csmLabels,
      productLabels, channelLabels, planLabels, healthLabels, companyChannelLabels, extraLabels,
    ] = await Promise.all([
      readCompleteCommercialRecords(dealProperties, gateway, CLIENT_PROGRESS_STAGE_IDS),
      getOwners(),
      optionLabels('deals', VIABILITY),
      optionLabels('deals', ONBOARDING),
      optionLabels('companies', INCIDENT),
      getPropertyOptionLabels('pm'),
      optionLabels('companies', 'csm'),
      getPropertyOptionLabels(productField),
      getPropertyOptionLabels(channelField),
      getPropertyOptionLabels(planField),
      optionLabels('companies', 'salud'),
      optionLabels('companies', companyChannelField),
      Promise.all(deliveryOptions.filter(key => key !== 'pm' && key !== productField)
        .map(async key => [key, await getPropertyOptionLabels(key).catch(() => new Map<string, string>())] as const)),
    ]);
    const associations = await readExactDealCompanyAssociations(deals.map(deal => deal.id));
    const people = new Map(owners.map(owner => [owner.id, [owner.firstName, owner.lastName].filter(Boolean).join(' ')]));
    const users = new Map<string, string>();
    for (const owner of owners) {
      const name = people.get(owner.id);
      if (name && owner.userId != null) users.set(String(owner.userId), name);
    }
    const labels = new Map<string, Map<string, string>>(extraLabels);
    labels.set('pm', pmLabels);
    labels.set(productField, productLabels);
    const assignments = new Map([...people, ...users]);
    const projects = deals.map((record): ClientProgressProject => {
      const { id, properties } = record;
      const stage = properties['dealstage'] as ClientProgressStage;
      if (!/^\d+$/.test(id) || properties['pipeline'] !== COMMERCIAL_PIPELINE || !CLIENT_PROGRESS_STAGE_IDS.includes(stage)) {
        throw Error('HubSpot devolvió un negocio fuera del alcance de Avance de clientes.');
      }
      const entries: ClientProgressProject['entries'] = {};
      for (const step of CLIENT_PROGRESS_STAGE_IDS) {
        const day = pipelineLocalDay(properties[stageEntryProperty(step)] ?? '');
        if (day) entries[step] = day;
      }
      const ownerId = field(properties, 'hubspot_owner_id') ?? '';
      const pm = field(properties, 'pm', pmLabels);
      const userId = field(properties, 'pm_version_user');
      const pmValue = pm ?? userId;
      const pmName = pmValue && /^\d+$/.test(pmValue)
        ? (pm ? people.get(pmValue) ?? users.get(pmValue) : users.get(pmValue) ?? people.get(pmValue))
          ?? 'Asignado · nombre sin resolver'
        : pmValue;
      const links = associations[id];
      if (!links) throw Error('Faltan asociaciones para el negocio.');
      return {
        id, stage, entries, opportunity: opportunityFields(properties,dealOpportunity),
        useCases: field(properties, DIIO_USE_CASES), diio: diioSummary(properties),
        kpi: Object.fromEntries(Object.keys(kpiFields).map(key => [key, field(properties, key)])),
        projectStatus: field(properties, 'status_proyecto')?.replace(/^4\. /, '') ?? null,
        handoff: field(properties, 'estado_del_traspaso_a_cs'),
        delivery: { ...projectFields(record, people, assignments, labels), stage, pm: pmName },
        name: field(properties, 'dealname') ?? `Negocio ${id}`,
        ...selectProjectCompany(links),
        ownerId,
        owner: people.get(ownerId) || null,
        pm: pmName,
        products: selectedLabels(properties[productField], productLabels),
        channels: selectedLabels(properties[channelField], channelLabels),
        botPlan: field(properties, planField, planLabels),
        kickoff: calendarDate(properties['fecha_kickoff']) || null,
        targetDelivery: calendarDate(properties['fecha_estimada_de_entrega']) || null,
        viability: field(properties, VIABILITY, viabilityLabels),
        viabilityReason: field(properties, VIABILITY_REASON),
        onboarding: field(properties, ONBOARDING, onboardingLabels),
        onboardingSummary: field(properties, ONBOARDING_SUMMARY),
      };
    });
    const companyIds = [...new Set(projects.flatMap(project => project.companyId ? [project.companyId] : []))];
    const resolveCsm = (value: string | null) => value && /^\d+$/.test(value)
      ? assignments.get(value) || 'Asignado · nombre sin resolver' : value;
    const companies = (await readCompanies(companyIds)).map(({ id, properties }) => ({
      id,
      name: field(properties, 'name') ?? `Empresa ${id}`,
      csm: resolveCsm(field(properties, 'csm', csmLabels)),
      opportunity: opportunityFields(properties,companyOpportunity),
      adobo: opportunityFields(properties,adoboFields),
      health: field(properties, 'salud', healthLabels),
      channels: selectedLabels(properties[companyChannelField], companyChannelLabels),
      employees: companyMetric(properties, 'numberofemployees'),
      mrrUsd: companyMetric(properties, 'mrr_neto'),
      adoption: field(properties, 'adopcion_observada'),
      retention: field(properties, 'senal_de_retencion'),
      riskReason: field(properties, 'motivo_riesgo'),
      riskPlan: field(properties, 'plan_accion_riesgo'),
      criticalIncident: field(properties, INCIDENT, incidentLabels),
      lastCriticalIncidentReason: field(properties, INCIDENT_REASON),
    }));
    await readStartHistory(projects);
    // Backfills can be written after go-live. Only accept our dated meeting summaries
    // for the same first entry, never today's project assessment.
    const reasonById = new Map(deals.map(d => [d.id, field(d.properties,'motivo_del_score_de_implementacion')]));
    const startFormat = new Intl.DateTimeFormat('es-CL', {
      day:'numeric', month:'short', year:'numeric', timeZone:'UTC',
    });
    for (const project of projects) {
      if (project.stage !== SERVICE_STARTED || project.startHealth || !project.startDay) continue;
      const reason = reasonById.get(project.id);
      const date = startFormat.format(new Date(project.startDay+'T00:00:00Z'));
      const label = reason?.split(' · ')[2];
      if (reason?.startsWith('Inicio de servicio · '+date+' · ') &&
          reason.endsWith('Reconstrucción cualitativa.') &&
          (label === 'Con seguimiento' || label === 'En preparación')) {
        project.startHealth = label + ' · reunión previa';
      } else if (project.projectStatus === 'No requiere desarrollo') {
        project.startHealth = 'Sin desarrollo · CRM actual';
      }
    }
    const csms = new Map(companies.map(company => [company.id, company.csm]));
    for (const project of projects) {
      const csm = csms.get(project.companyId ?? '');
      if (csm) {
        project.delivery.csm = csm;
        project.delivery.csmSource = 'company';
      }
    }
    return { generatedAt: new Date().toISOString(), projects, companies };
  });
}
