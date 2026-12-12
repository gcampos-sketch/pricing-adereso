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

export const getDevelopmentDealSignals = createServerFn({ method: 'POST' })
  .middleware([requireMfa])
  .validator((input: { ids: string[] }) => {
    if (!Array.isArray(input?.ids) || !input.ids.length || input.ids.length > 100 ||
      input.ids.some(id => typeof id !== 'string' || !/^\d{1,20}$/.test(id))) {
      throw new Error('Selección de negocios inválida.');
    }
    return { ids: [...new Set(input.ids)] };
  })
  .handler(async ({ data }) => {
    const { readDevelopmentDealSignals } = await import('./project-delivery.server');
    return readDevelopmentDealSignals(data.ids);
  });
