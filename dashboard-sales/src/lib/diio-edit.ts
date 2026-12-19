import { z } from 'zod';
import { discoveryFields, deliveryFields, kpiFields, spicedFields, companyFields, companyOpportunityFields } from './diio-use-cases';

const delivery = { ...deliveryFields, diio_detalle_onboarding: 'Detalle de onboarding' };
const { diio__ultima_actualizacion: _companyUpdate, ...companyOpportunityEditable } = companyOpportunityFields;
export const sections = {
  deals: [
    ['Necesidad y alcance', discoveryFields], ['SPICED', spicedFields],
    ['Medición de éxito', kpiFields], ['Implementación y traspaso', delivery],
  ],
  companies: [['Adopción y continuidad', companyFields], ['Retención y expansión', companyOpportunityEditable]],
} as const;

const id = z.string().regex(/^[1-9]\d{0,19}$/);
export const targetSchema = z.object({ dealId: id, companyId: id.optional() }).strict();
export type Target = z.infer<typeof targetSchema>;
export const objectOf = (target: Target) => target.companyId ? 'companies' : 'deals';
export const fieldsOf = (target: Target) => sections[objectOf(target)].flatMap(([, group]) => Object.keys(group));
export const editSchema = targetSchema.extend({
  field: z.string(), before: z.string().max(65536), value: z.string().max(65536),
}).strict().refine(data => fieldsOf(data).includes(data.field), 'Campo no editable');
export type Edit = z.infer<typeof editSchema>;
export type Control = {
  kind: 'single' | 'multi' | 'number' | 'text';
  options: { label: string; value: string }[];
};

export function equalValue(control: Control, a: string, b: string) {
  if (!a || !b) return a === b;
  if (control.kind === 'number') return Number(a) === Number(b);
  if (control.kind === 'multi') return a.split(';').sort().join(';') === b.split(';').sort().join(';');
  return a === b;
}

export function validChange(control: Control, before: string, value: string) {
  if (equalValue(control, before, value)) return false;
  if (value === '') return true; // Explicit removal is reviewed separately in the editor.
  if (control.kind === 'text') return !!value.trim() && !value.includes('\0');
  if (control.kind === 'number') return /^-?\d+(\.\d+)?$/.test(value) && Number.isFinite(Number(value));
  const parts = control.kind === 'multi' ? value.split(';') : [value];
  return new Set(parts).size === parts.length &&
    parts.every(part => part && control.options.some(option => option.value === part));
}

export async function applyChange(input: Edit, control: Control, read: () => Promise<string>, write: (value: string) => Promise<void>) {
  const data = editSchema.parse(input);
  if (!validChange(control, data.before, data.value)) return 'invalid';
  const current = await read();
  if (current !== data.before) return 'conflict';
  // Never retry an ambiguous PATCH. Check the actual value even after a transport error.
  try { await write(data.value); } catch { /* read back below */ }
  return equalValue(control, await read(), data.value) ? 'verified' : 'unverified';
}
