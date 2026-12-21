import { createServerFn } from '@tanstack/react-start';
import { requireMfa } from './require-mfa';

/** Resolve only the authenticated account's default destination; not an access rule. */
export const getDashboardEntryView = createServerFn({ method: 'GET' })
  .middleware([requireMfa])
  .handler(async ({ context }): Promise<'avance-clientes' | 'comercial'> => {
    const { getOwners } = await import('./hubspot.server');
    const { isPrimaryCustomerSuccess } = await import('./owner-roles');
    const email = String(context.claims.email ?? '');
    return isPrimaryCustomerSuccess(email, await getOwners()) ? 'avance-clientes' : 'comercial';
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
