import { createServerFn } from '@tanstack/react-start';
import { requireMfa } from './require-mfa';
import { analysisFields, deliveryFields } from './diio-use-cases';
import { SDR_PIPELINE } from './pipeline-analysis';

export const getDiioDetail = createServerFn({ method: 'GET' })
  .middleware([requireMfa])
  .inputValidator((id: string) => {
    if (typeof id !== 'string' || !/^\d{1,20}$/.test(id)) throw Error('Negocio inválido');
    return id;
  })
  .handler(async ({ data: id }) => {
    const { gateway, COMMERCIAL_PIPELINE } = await import('./hubspot.server');
    const fields = [...analysisFields, ...Object.keys(deliveryFields)];
    const row = await gateway<{ id: string; properties: Record<string, string | null> }>(
      '/crm/v3/objects/deals/' + id + '?properties=pipeline,' + fields.join(','),
    );
    if (row.id !== id || ![COMMERCIAL_PIPELINE, SDR_PIPELINE].includes(row.properties['pipeline'] ?? ''))
      throw Error('Negocio fuera de alcance');
    return Object.fromEntries(fields.map(key => [key, row.properties[key]?.trim() || null]));
  });
