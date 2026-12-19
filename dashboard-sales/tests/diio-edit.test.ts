import { expect, test } from 'bun:test';
import { applyChange, editSchema, fieldsOf, validChange, type Control } from '../src/lib/diio-edit';

const input = { dealId: '123', field: 'diio_caso_de_uso_alternativas', before: 'A', value: 'A;B' };
const multi: Control = { kind: 'multi', options: ['A','B'].map(value => ({ label: value, value })) };
test('only exact business and company fields and positive native ids', () => {
  expect(fieldsOf(input)).toHaveLength(26);
  expect(fieldsOf({ dealId: '1', companyId: '2' })).toHaveLength(15);
  expect(editSchema.safeParse({ ...input, companyId: '2', field: 'diio__salud_de_la_cuenta_estado' }).success).toBe(true);
  expect(editSchema.safeParse({ ...input, companyId: '2', field: 'diio__ultima_actualizacion' }).success).toBe(false);
  expect(editSchema.safeParse({ ...input, companyId: '2', field: 'adobo_salud_empresa' }).success).toBe(false);
  for (const patch of [{ field: 'salud', companyId: '2' }, { field: 'pipeline' }, { field: 'toString' },
    { companyId: '2' }, { field: 'adopcion_observada' }, { dealId: '1/notes' }, { companyId: '' }, { properties: {} }])
    expect(editSchema.safeParse({ ...input, ...patch }).success).toBe(false);
  expect(editSchema.safeParse({ ...input, companyId: '2', field: 'adopcion_observada' }).success).toBe(true);
});
test('accept zero, false and deliberate deletion, reject foreign values and no-ops', () => {
  const num: Control = { kind: 'number', options: [] };
  expect(validChange(num, '', '0')).toBe(true);
  expect(validChange(num, '0', '')).toBe(true);
  expect(validChange(num, '0', '0.0')).toBe(false);
  expect(validChange(num, '', 'Infinity')).toBe(false);
  expect(validChange({kind:'single',options:[{label:'No',value:'false'}]}, '', 'false')).toBe(true);
  for (const bad of ['A;A', 'B;A', 'A;C', ';B']) expect(validChange(multi, 'A;B', bad)).toBe(false);
  expect(validChange({ ...multi, kind: 'single' }, '', 'A;B')).toBe(false);
});
test('stale and invalid drafts never write, uncertain result never resends', async () => {
  let writes = 0;
  const send = async () => { writes++; throw Error('timeout'); };
  expect(await applyChange(input, multi, async () => 'B', send)).toBe('conflict');
  expect(await applyChange({...input,value:'C'}, multi, async () => 'A', send)).toBe('invalid');
  expect(writes).toBe(0);
  expect(await applyChange(input, multi, async () => 'A', send)).toBe('unverified');
  expect(writes).toBe(1);
  expect(await applyChange(input, multi, async () => writes === 1 ? 'A' : 'B;A', send)).toBe('verified');
  expect(writes).toBe(2);
});
