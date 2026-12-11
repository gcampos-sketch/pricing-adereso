import { PORTAL_ID } from './pulse.server';
import {
  COMMERCIAL_PIPELINE, gateway, getCached, getOwners, invalidateCache, readCompleteCommercialRecords, TTL_DEALS, TTL_SLOW,
  type Props, type RawDeal,
} from './hubspot.server';
import { readExactDealCompanyAssociations } from './customer-directory.server';
import { pipelineLocalDay } from './pipeline-cohorts';
import {
  CLIENT_PROGRESS_STAGE_IDS, selectProjectCompany, stageEntryProperty,
  type ClientProgressProject, type ClientProgressReport, type ClientProgressStage,
} from './client-progress';

export { PORTAL_ID };

const VIABILITY = 'diio_status_puesta_en_marcha_proyecto';
const VIABILITY_REASON = 'diio_motivo_status_puesta_en_marcha';
const ONBOARDING = 'diio_resultado_onboarding';
const ONBOARDING_SUMMARY = 'diio_detalle_onboarding';
const INCIDENT = 'diio_incidencia_critica';
const INCIDENT_REASON = 'diio_ultimo_motivo_incidencia_critica';

const dealProperties = [
  'dealname', 'dealstage', 'pipeline', 'hubspot_owner_id', VIABILITY, VIABILITY_REASON, ONBOARDING,
  ONBOARDING_SUMMARY, ...CLIENT_PROGRESS_STAGE_IDS.map(stageEntryProperty),
];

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

async function readCompanies(ids: string[]) {
  const companies: RawDeal[] = [];
  for (let offset = 0; offset < ids.length; offset += 100) {
    const batch = ids.slice(offset, offset + 100);
    const page = await gateway<{ results: RawDeal[]; errors?: unknown[]; numErrors?: number }>(
      '/crm/v3/objects/companies/batch/read', {
        method: 'POST',
        body: JSON.stringify({
          properties: ['name', INCIDENT, INCIDENT_REASON],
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

const CACHE = 'client-progress/v1';

export function readClientProgress(fresh = false): Promise<ClientProgressReport> {
  if (fresh) invalidateCache(CACHE);
  return getCached(CACHE, TTL_DEALS, async () => {
    const [deals, owners, viabilityLabels, onboardingLabels, incidentLabels] = await Promise.all([
      readCompleteCommercialRecords(dealProperties, gateway, CLIENT_PROGRESS_STAGE_IDS),
      getOwners(),
      optionLabels('deals', VIABILITY),
      optionLabels('deals', ONBOARDING),
      optionLabels('companies', INCIDENT),
    ]);
    const associations = await readExactDealCompanyAssociations(deals.map(deal => deal.id));
    const people = new Map(owners.map(owner => [owner.id, [owner.firstName, owner.lastName].filter(Boolean).join(' ')]));
    const projects = deals.map(({ id, properties }): ClientProgressProject => {
      const stage = properties['dealstage'] as ClientProgressStage;
      if (properties['pipeline'] !== COMMERCIAL_PIPELINE || !CLIENT_PROGRESS_STAGE_IDS.includes(stage)) {
        throw Error('HubSpot devolvió un negocio fuera del alcance de Avance de clientes.');
      }
      const entries: ClientProgressProject['entries'] = {};
      for (const step of CLIENT_PROGRESS_STAGE_IDS) {
        const day = pipelineLocalDay(properties[stageEntryProperty(step)] ?? '');
        if (day) entries[step] = day;
      }
      const ownerId = field(properties, 'hubspot_owner_id') ?? '';
      const links = associations[id];
      if (!links) throw Error('Faltan asociaciones para el negocio.');
      return {
        id, stage, entries,
        name: field(properties, 'dealname') ?? `Negocio ${id}`,
        ...selectProjectCompany(links),
        ownerId,
        owner: people.get(ownerId) || null,
        viability: field(properties, VIABILITY, viabilityLabels),
        viabilityReason: field(properties, VIABILITY_REASON),
        onboarding: field(properties, ONBOARDING, onboardingLabels),
        onboardingSummary: field(properties, ONBOARDING_SUMMARY),
      };
    });
    const companyIds = [...new Set(projects.flatMap(project => project.companyId ? [project.companyId] : []))];
    const companies = (await readCompanies(companyIds)).map(({ id, properties }) => ({
      id,
      name: field(properties, 'name') ?? `Empresa ${id}`,
      criticalIncident: field(properties, INCIDENT, incidentLabels),
      lastCriticalIncidentReason: field(properties, INCIDENT_REASON),
    }));
    return { generatedAt: new Date().toISOString(), projects, companies };
  });
}
