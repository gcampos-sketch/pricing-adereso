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
