import { analysisFields, diioSummary, DIIO_USE_CASES } from './diio-use-cases';
import { ICP_FIT_LABELS, icpScoreValue } from './loss-prior-score';
import { buildPipelineTrends } from './pipeline-stage-trends';
import { readPipelineCreativeCatalog } from './pipeline-creative-catalog.server';
import { searchAll } from './customer-directory.server';
import { acquisitionOf, segmentOf } from './deal-segment';
import { COMMERCIAL_PIPELINE, gateway, getCached, getPropertyOptionLabels, type RawDeal } from './hubspot.server';
import { roleOfOwner, type RoleFilter } from './owner-roles';
import {
  SDR_PIPELINE, STAGES, contactRole, creationPeriod, nativeTime, trackedMetaAd, type PipelineDeal, type PipelineReport, type StageId,
} from './pipeline-analysis';

const lossReasonProperty = 'razones_de_cierre_perdidos_especifico';
const stageIds = Object.keys(STAGES) as StageId[];
const dealProperties = ['dealname', 'pipeline', 'dealstage', 'createdate', 'hubspot_owner_id', 'dealtype',
  'fuente_de_creacion', 'negocio_inbound', ...analysisFields, 'industria_deal', 'hs_analytics_source', 'hs_analytics_source_data_1',
  'hs_analytics_source_data_2', 'amount', 'adobo_icp_fit', 'adobo_icp_score', lossReasonProperty, ...stageIds.map(id => `hs_v2_date_entered_${id}`)];
const contactProperties = ['key_contact', 'hs_analytics_first_url', 'hs_analytics_first_visit_timestamp', 'hs_analytics_first_timestamp'];

type ContactLink = { toObjectId: string | number; associationTypes: { label: string | null }[] };
type LinkPage = { results: ContactLink[]; paging?: { next?: { after: string } } };
type LinkBatch = {
  results: { from: { id: string }; to: ContactLink[]; paging?: LinkPage['paging'] }[];
  errors?: { subCategory: string; context?: { fromObjectId?: string[] } }[];
};

async function mapBatches<T>(items: T[], batchSize: number, read: (batch: T[]) => Promise<void>) {
  for (let offset = 0; offset < items.length; offset += batchSize * 3) {
    await Promise.all([0, 1, 2].map(slot => items.slice(offset + slot * batchSize, offset + (slot + 1) * batchSize))
      .filter(batch => batch.length).map(read));
  }
}

async function readContactEvidence(ids: string[]) {
  const links = new Map<string, ContactLink[]>();
  await mapBatches(ids, 75, async batch => {
    const expected = new Set(batch);
    try {
      const page = await gateway<LinkBatch>('/crm/v4/associations/deals/contacts/batch/read', {
        method: 'POST', body: JSON.stringify({ inputs: batch.map(id => ({ id })) }),
      });
      for (const error of page.errors ?? []) {
        if (error.subCategory === 'crm.associations.NO_ASSOCIATIONS_FOUND') {
          for (const id of error.context?.fromObjectId ?? []) if (expected.has(id)) links.set(id, []);
        }
      }
      for (const row of page.results ?? []) {
        if (!expected.has(row.from.id)) continue;
        const all = [...row.to];
        let after = row.paging?.next?.after;
        const seen = new Set<string>();
        try {
          while (after) {
            if (seen.has(after)) throw Error('Paginación repetida.');
            seen.add(after);
            const next = await gateway<LinkPage>(`/crm/v4/objects/deals/${row.from.id}/associations/contacts?limit=500&after=${encodeURIComponent(after)}`);
            all.push(...next.results);
            after = next.paging?.next?.after;
          }
          links.set(row.from.id, all);
        } catch {
          links.delete(row.from.id);
        }
      }
    } catch {
      // A missing batch remains unknown for its deals. Milestones still come from the completed deal read.
    }
  });

  const contactIds = [...new Set([...links.values()].flatMap(group => group.map(link => String(link.toObjectId))))];
  const contacts = new Map<string, RawDeal>();
  await mapBatches(contactIds, 100, async batch => {
    const expected = new Set(batch);
    try {
      const response = await gateway<{ results: RawDeal[] }>('/crm/v3/objects/contacts/batch/read', {
        method: 'POST', body: JSON.stringify({ inputs: batch.map(id => ({ id })), properties: contactProperties }),
      });
      for (const row of response.results ?? []) if (expected.has(row.id)) contacts.set(row.id, row);
    } catch {
      // No credit is assigned from a subset of a deal's contacts.
    }
  });
  return { links, contacts };
}

type Scope = { periods: string[]; role: RoleFilter; owner: string };
async function loadPipelineAnalysis({ periods, role, owner }: Scope): Promise<PipelineReport> {
  const readAt = new Date();
  const now = readAt.getTime();
  const [records, sourceLabels, industryLabels, typeLabels, lossReasonLabels] = await Promise.all([
    searchAll('deals', [SDR_PIPELINE, COMMERCIAL_PIPELINE].map(value => ({
      filters: [{ propertyName: 'pipeline', operator: 'EQ', value }],
    })), dealProperties),
    getPropertyOptionLabels('fuente_de_creacion'), getPropertyOptionLabels('industria_deal'), getPropertyOptionLabels('dealtype'),
    getPropertyOptionLabels(lossReasonProperty).catch(() => new Map<string, string>()),
  ]);
  const scoped = [...new Map(records.map(row => [row.id, row])).values()].filter(({ properties: p }) =>
    (p['pipeline'] === SDR_PIPELINE || p['pipeline'] === COMMERCIAL_PIPELINE) &&
    (owner === 'team' || owner === p['hubspot_owner_id']) &&
    (role === 'all' || roleOfOwner(p['hubspot_owner_id'] ?? '') === role));
  const cohort = scoped.filter(row => periods.includes(creationPeriod(row.properties['createdate'], now) ?? ''));
  const sortedPeriods = [...periods].sort();
  const firstPeriod = sortedPeriods[0]!;
  const lastPeriod = sortedPeriods.at(-1)!;
  const earliest = Date.UTC(Number(firstPeriod.slice(0, 4)), (Number(firstPeriod.at(-1)) - 1) * 3 - 6, 1);
  const latest = Math.min(now, Date.UTC(Number(lastPeriod.slice(0, 4)), Number(lastPeriod.at(-1)) * 3, 1) + 86_400_000);
  const inHistory = (raw: string | null | undefined) => {
    const time = nativeTime(raw);
    return time >= earliest && time <= latest;
  };
  const cohortIds = new Set(cohort.map(row => row.id));
  const historical = scoped.filter(row => !cohortIds.has(row.id) &&
    (inHistory(row.properties['createdate']) || stageIds.some(id => inHistory(row.properties[`hs_v2_date_entered_${id}`]))));
  // Contact and ad groups use creation dates. Older deals relevant only to a milestone need no extra contact scan.
  const contactIds = [...cohort, ...historical.filter(row => inHistory(row.properties['createdate']))].map(row => row.id);
  const { links, contacts } = await readContactEvidence(contactIds);
  const catalog = readPipelineCreativeCatalog(process.env['PIPELINE_CREATIVE_CATALOG_JSON']);
  const stageEvidence = ({ id, properties: p }: RawDeal) => {
    const motion = acquisitionOf(p);
    const entries: PipelineDeal['entries'] = {};
    for (const stage of stageIds) {
      const date = p[`hs_v2_date_entered_${stage}`];
      if (date && nativeTime(date) <= now) entries[stage] = date;
    }
    const source = p['fuente_de_creacion']?.trim() ?? '';
    const industry = p['industria_deal']?.trim() ?? '';
    return {
      id, createdAt: p['createdate'] ?? '', entries, motion, segment: segmentOf(p), source,
      diio: diioSummary(p), useCases: p[DIIO_USE_CASES]?.trim() || null,
      industry: industryLabels.get(industry) || industry || 'Sin industria',
    };
  };
  const trends = buildPipelineTrends(scoped.map(stageEvidence), now);
  const buildDeal = (record: RawDeal): PipelineDeal => {
    const { properties: p } = record;
    const evidence = stageEvidence(record);
    const { id, motion, source } = evidence;
    const associated = links.get(id);
    const contactRead = Boolean(associated?.every(link => contacts.has(String(link.toObjectId))));
    const linked = contactRead ? (associated ?? []).map(link => {
      const contact = contacts.get(String(link.toObjectId))!;
      return { ...contact, labels: link.associationTypes.flatMap(type => type.label ? [type.label] : []) };
    }) : [];
    const ad = motion === 'Inbound' ? trackedMetaAd(linked, p['createdate']) : null;
    const creative = ad ? catalog.ads.get(ad.id) : undefined;
    const type = p['dealtype']?.trim() ?? '';
    const amount = Number(p['amount'] ?? 0);
    const hasPositiveAmount = Number.isFinite(amount) && amount > 0;
    const fit = p['adobo_icp_fit']?.trim() ?? '';
    const icpFit = Object.hasOwn(ICP_FIT_LABELS, fit) ? fit as NonNullable<PipelineDeal['icpFit']> : undefined;
    const lossReasons = [...new Set((p[lossReasonProperty] ?? '').split(';').flatMap(value => {
      const label = lossReasonLabels.get(value.trim());
      return label ? [label] : [];
    }))];
    const traffic = p['hs_analytics_source'];
    const analyticsCampaign = traffic === 'PAID_SOCIAL' ? p['hs_analytics_source_data_2'] : traffic === 'PAID_SEARCH' ? p['hs_analytics_source_data_1'] : null;
    return {
      ...evidence, name: p['dealname']?.trim() || `Deal ${id}`, stage: p['dealstage'] ?? '', commercial: p['pipeline'] === COMMERCIAL_PIPELINE,
      sourceLabel: sourceLabels.get(source) || source || 'Sin fuente',
      dealType: typeLabels.get(type) || type || 'Sin tipo',
      role: contactRead ? contactRole(linked) : 'Lectura pendiente',
      adId: ad?.id ?? null, ...(creative ? { creative } : {}),
      campaign: ad?.campaign || (analyticsCampaign ? `${analyticsCampaign} (fuente original)` : 'Sin campaña rastreada'),
      contactRead, hasPositiveAmount, icpScore: icpScoreValue(p['adobo_icp_score']), ...(icpFit ? { icpFit } : {}), ...(lossReasons.length ? { lossReasons } : {}),
    } satisfies PipelineDeal;
  };
  return { readAt: readAt.toISOString(), trends, creativeCatalogStatus: catalog.status,
    undated: scoped.filter(row => creationPeriod(row.properties['createdate'], now) === null).length,
    deals: cohort.map(buildDeal), historicalDeals: historical.map(buildDeal) };
}

export function readPipelineAnalysis(scope: Scope) {
  return getCached(`pipeline-analysis/v7:${scope.role}:${scope.owner}:${scope.periods.join(',')}`, 90_000, () => loadPipelineAnalysis(scope));
}
