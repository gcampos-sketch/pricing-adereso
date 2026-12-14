import { analysisFields, diioSummary, DIIO_USE_CASES } from './diio-use-cases';
import { COMMERCIAL_PIPELINE, getCached, getOwners, getPropertyOptionLabels, readCompleteCommercialRecords } from './hubspot.server';
import { roleOwnerIds, type RoleFilter } from './owner-roles';
import { segmentOf } from './deal-segment';
import { SALES_STAGES } from './pipeline-analysis';
import { missingIndustry, missingSize, pipelineEntry, pipelineProducts, type PipelineProfileReport } from './pipeline-profile';
import { profileQuantityKeys, readProfilePricing } from './pipeline-profile-pricing';

const properties = [
  'pipeline', 'dealname', 'dealstage', 'hubspot_owner_id', 'dealtype', 'fuente_de_creacion',
  'negocio_inbound', 'adobo_icp_fit', 'adobo_icp_score', ...analysisFields, 'industria_deal', 'tamano_de_empresa_deal', 'tamano_empresa_empleados',
  'productos_a_contratar', 'hs_v2_date_entered_1144383754', 'hs_v2_date_entered_171385863',
  'hs_mrr', 'otf', 'deal_currency_code', ...profileQuantityKeys,
];
const label = (labels: ReadonlyMap<string, string>, raw: string | null | undefined) => {
  const value = raw?.trim() ?? '';
  return labels.get(value) ?? value;
};

export async function readPipelineProfile(role: RoleFilter, owner: string): Promise<PipelineProfileReport> {
  const report = await getCached('pipeline-profile/v4', 90_000, async (): Promise<Omit<PipelineProfileReport, 'deals'> & { deals: (PipelineProfileReport['deals'][number] & { ownerId: string })[] }> => {
    const [records, owners, types, industries, sizes, products] = await Promise.all([
      readCompleteCommercialRecords(properties), getOwners(), getPropertyOptionLabels('dealtype'),
      getPropertyOptionLabels('industria_deal'), getPropertyOptionLabels('tamano_empresa_empleados'),
      getPropertyOptionLabels('productos_a_contratar'),
    ]);
    const names = new Map(owners.map(row => [row.id, [row.firstName, row.lastName].filter(Boolean).join(' ')]));
    const now = Date.now();
    return {
      readAt: new Date(now).toISOString(),
      deals: records.filter(row => row.properties['pipeline'] === COMMERCIAL_PIPELINE).map(({ id, properties: p }) => {
        const ownerId = p['hubspot_owner_id'] ?? '';
        const type = p['dealtype']?.trim() ?? '';
        const stage = p['dealstage']?.trim() ?? '';
        return {
          id, name: p['dealname']?.trim() || `Negocio ${id}`,
          url: `https://app.hubspot.com/contacts/23480943/deal/${id}`,
          ownerId, owner: names.get(ownerId) || 'Sin comercial registrado',
          type, typeLabel: type === 'newbusiness' ? 'Oportunidad' : label(types, type) || 'Sin tipo registrado',
          segment: segmentOf(p),
          diio: diioSummary(p), useCases: p[DIIO_USE_CASES]?.trim() || null,
          industry: label(industries, p['industria_deal']) || missingIndustry,
          icpFit: p['adobo_icp_fit'] ?? null,
          icpScore: p['adobo_icp_score'] ?? null,
          size: p['tamano_de_empresa_deal']?.trim() || label(sizes, p['tamano_empresa_empleados']) || missingSize,
          products: pipelineProducts(p['productos_a_contratar'], products),
          pricing: readProfilePricing(p),
          stage, stageLabel: SALES_STAGES[stage as keyof typeof SALES_STAGES] ?? (stage || 'Sin etapa registrada'),
          enteredAt: pipelineEntry([p['hs_v2_date_entered_1144383754'], p['hs_v2_date_entered_171385863']], now),
        };
      }),
    };
  });
  const allowed = roleOwnerIds(role);
  return {
    readAt: report.readAt,
    deals: report.deals.filter(row => (!allowed || allowed.has(row.ownerId)) && (owner === 'team' || row.ownerId === owner))
      .map(({ ownerId: _ownerId, ...deal }) => deal),
  };
}
