import { createServerFn } from '@tanstack/react-start';
import { requireMfa } from './require-mfa';
import type { RoleFilter } from './owner-roles';

export const getPipelineProfile = createServerFn({ method: 'GET' })
  .middleware([requireMfa])
  .inputValidator((input: { owner: string; role?: RoleFilter }) => {
    if (typeof input?.owner !== 'string' || !/^(team|\d{1,20})$/.test(input.owner))
      throw Error('Comercial inválido.');
    const role: RoleFilter = input.role === 'AE' || input.role === 'KAM' ? input.role : 'all';
    return { owner: input.owner, role };
  })
  .handler(async ({ data }) => {
    const { readPipelineProfile } = await import('./pipeline-profile.server');
    return JSON.stringify(await readPipelineProfile(data.role, data.owner));
  });
