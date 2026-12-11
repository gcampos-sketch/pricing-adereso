import { createServerFn } from '@tanstack/react-start';
import { requireMfa } from './require-mfa';

export const getClientProgress = createServerFn({ method: 'GET' })
  .middleware([requireMfa])
  .inputValidator((input: { fresh?: boolean }) => ({ fresh: input?.fresh === true }))
  .handler(async ({ data }) => {
    const { readClientProgress, PORTAL_ID } = await import('./client-progress.server');
    return { ...await readClientProgress(data.fresh), portalId: PORTAL_ID };
  });
