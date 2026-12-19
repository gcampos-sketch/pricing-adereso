import { COMMERCIAL_PIPELINE, gateway, getCached, invalidateCache, type RawDeal } from './hubspot.server';
import { SDR_PIPELINE } from './pipeline-analysis';
import { readExactDealCompanyAssociations } from './customer-directory.server';
import { selectProjectCompany } from './client-progress';
import { applyChange, fieldsOf, objectOf, type Control, type Edit, type Target } from './diio-edit';

const pathOf = (t: Target) => '/crm/v3/objects/' + objectOf(t) + '/' + (t.companyId ?? t.dealId);

async function scopedRead(t: Target, fields: string[]) {
  const deal = await gateway<RawDeal>('/crm/v3/objects/deals/' + t.dealId +
    '?properties=pipeline,dealname' + (t.companyId ? '' : ',' + fields.join(',')));
  if (deal.id !== t.dealId || ![COMMERCIAL_PIPELINE, SDR_PIPELINE].includes(deal.properties['pipeline'] ?? ''))
    throw Error('Negocio fuera de alcance');
  if (!t.companyId) return deal;
  const links = await readExactDealCompanyAssociations([t.dealId]);
  if (selectProjectCompany(links[t.dealId] ?? []).companyId !== t.companyId)
    throw Error('Verifica la empresa asociada al proyecto');
  const company = await gateway<RawDeal>(pathOf(t) + '?properties=name,' + fields.join(','));
  if (company.id !== t.companyId) throw Error('Empresa fuera de alcance');
  return company;
}

type Property = {
  name: string; type: string; fieldType: string; calculated?: boolean;
  modificationMetadata?: { readOnlyValue?: boolean };
  options?: { label: string; value: string; hidden?: boolean }[];
};
function controlOf(p: Property): Control | null {
  if (p.calculated || p.modificationMetadata?.readOnlyValue) return null;
  if (p.type === 'string' || p.type === 'number') return { kind: p.type === 'number' ? 'number' : 'text', options: [] };
  if (!['enumeration', 'bool'].includes(p.type)) return null;
  const options = (p.options ?? []).filter(o => o.value && !o.hidden).map(({ value, label }) =>
    ({ value, label: p.type === 'bool' ? (value === 'true' ? 'Sí' : 'No') : label || value }));
  return options.length ? { kind: p.fieldType === 'checkbox' ? 'multi' : 'single', options } : null;
}

export async function detail(t: Target) {
  const fields = fieldsOf(t);
  const row = await scopedRead(t, fields);
  const object = objectOf(t);
  const controls = await getCached('diio-controls/v2:' + object, 300_000, async () => {
    const metadata = await gateway<{ results: Property[] }>('/crm/v3/properties/' + object);
    return Object.fromEntries(metadata.results.filter(p => fields.includes(p.name)).map(p => [p.name, controlOf(p)]));
  });
  return { name: row.properties[t.companyId ? 'name' : 'dealname'] || row.id,
    values: Object.fromEntries(fields.map(key => [key, row.properties[key] ?? ''])), controls };
}

export async function save(data: Edit) {
  const property = await gateway<Property>('/crm/v3/properties/' + objectOf(data) + '/' + data.field);
  const control = controlOf(property);
  if (property.name !== data.field || !control) return 'invalid';
  return applyChange(data, control,
    async () => (await scopedRead(data, [data.field])).properties[data.field] ?? '',
    async value => {
      try {
        await gateway(pathOf(data), { method: 'PATCH', body: JSON.stringify({ properties: { [data.field]: value } }) });
      } finally {
        for (const prefix of ['commercial-deals', 'deals:', 'client-progress/', 'project-delivery/', 'pipeline-analysis/',
          'price-conversion/', 'deal-activity-analysis/']) invalidateCache(prefix);
      }
    });
}
