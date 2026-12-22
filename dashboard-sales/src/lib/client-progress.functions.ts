import { createServerFn } from '@tanstack/react-start';
import { requireMfa } from './require-mfa';

/** Account-specific dashboard navigation; resolved from the MFA-authenticated identity. */
export const getDashboardEntryView = createServerFn({ method: 'GET' })
  .middleware([requireMfa])
  .handler(async ({ context }): Promise<{ defaultView: 'avance-clientes' | 'comercial'; canViewCommissions: boolean }> => {
    const { getOwners } = await import('./hubspot.server');
    const { isPrimaryCustomerSuccess, canViewCommercialCommissions } = await import('./owner-roles');
    const email = String(context.claims.email ?? '');
    const owners = await getOwners();
    return { defaultView: isPrimaryCustomerSuccess(email, owners) ? 'avance-clientes' : 'comercial', canViewCommissions: canViewCommercialCommissions(email, owners) };
  });

export const getClientProgress = createServerFn({ method: 'GET' })
  .middleware([requireMfa])
  .inputValidator((input: { fresh?: boolean }) => ({ fresh: input?.fresh === true }))
  .handler(async ({ data }) => {
    const { readClientProgress, PORTAL_ID } = await import('./client-progress.server');
    return { ...await readClientProgress(data.fresh), portalId: PORTAL_ID };
  });

export const getClientSupport = createServerFn({ method: 'GET' })
  .middleware([requireMfa])
  .inputValidator((input: import('./client-support.server').SupportRecord) => {
    if (!input || !['company', 'deal'].includes(input.kind) || typeof input.id !== 'string' || !/^\d{1,20}$/.test(input.id)) {
      throw new Error('Registro de soporte inválido.');
    }
    return { kind: input.kind, id: input.id };
  })
  .handler(async ({ data }) => {
    const { readClientSupport } = await import('./client-support.server');
    return readClientSupport(data);
  });

export const getClientProgressMeetings = createServerFn({ method: 'GET' })
  .middleware([requireMfa])
  .handler(async () => {
    const { readClientProgressMeetings } = await import('./client-progress-meetings.server');
    return readClientProgressMeetings();
  });
