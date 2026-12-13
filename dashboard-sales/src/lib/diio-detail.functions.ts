import { createServerFn } from '@tanstack/react-start';
import { requireMfa } from './require-mfa';
import { targetSchema, editSchema, type Target, type Edit } from './diio-edit';

export const getDiioDetail = createServerFn({ method: 'GET' })
  .middleware([requireMfa])
  .inputValidator((input: Target) => targetSchema.parse(input))
  .handler(async ({ data }) => (await import('./diio-edit.server')).detail(data));

export const updateDiioField = createServerFn({ method: 'POST' })
  .middleware([requireMfa])
  .inputValidator((input: Edit) => editSchema.parse(input))
  .handler(async ({ data }) => (await import('./diio-edit.server')).save(data));
