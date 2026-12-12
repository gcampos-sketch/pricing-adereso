import { createServerFn } from '@tanstack/react-start';
import type { RoleFilter } from './owner-roles';
import { requireMfa } from './require-mfa';

export const getProjectDelivery = createServerFn({ method: 'GET' })
  .middleware([requireMfa])
  .validator((input: { role?: string; fresh?: boolean }) => ({
    role: (input?.role === 'AE' || input?.role === 'KAM' ? input.role : 'all') as RoleFilter,
    fresh: input?.fresh === true,
  }))
  .handler(async ({ data }) => {
    const { readProjectDelivery } = await import('./project-delivery.server');
    return readProjectDelivery(data.role, data.fresh);
  });

function validateDevelopmentDeals(input: { ids: string[] }) {
  if (!Array.isArray(input?.ids) || !input.ids.length || input.ids.length > 100 ||
    input.ids.some(id => typeof id !== 'string' || !/^\d{1,20}$/.test(id))) {
    throw new Error('Selección de negocios inválida.');
  }
  return { ids: [...new Set(input.ids)] };
}

export const getDevelopmentDealSignals = createServerFn({ method: 'POST' })
  .middleware([requireMfa])
  .validator(validateDevelopmentDeals)
  .handler(async ({ data }) => {
    const { readDevelopmentDealSignals } = await import('./project-delivery.server');
    return readDevelopmentDealSignals(data.ids);
  });

export const getDevelopmentDealContact = createServerFn({ method: 'POST' })
  .middleware([requireMfa])
  .validator(validateDevelopmentDeals)
  .handler(async ({ data }) => {
    const { readDevelopmentDealContact } = await import('./project-delivery.server');
    return readDevelopmentDealContact(data.ids);
  });
