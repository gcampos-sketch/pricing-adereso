import { expect, test } from 'bun:test';
import { readCompanies } from '../src/lib/client-progress.server';
import type { gateway } from '../src/lib/hubspot.server';

const ids = Array.from({ length: 51 }, (_, index) => String(index + 1));
const company = (id: string) => ({ id, properties: { name: `Cuenta ${id}`, hubspot_owner_id: 'owner' },
  propertiesWithHistory: { adobo_nivel_de_riesgo: [{ value: 'Medio', timestamp: '2026-12-21T12:00:00Z' }] } });
const inputIds = (init?: RequestInit) => (JSON.parse(String(init?.body)).inputs as { id: string }[]).map(item => item.id);

test('51 companies with native history use complete 50+1 batches and deduplicate requested IDs', async () => {
  const batches: string[][] = [];
  const request = (async (path: string, init?: RequestInit) => {
    const input = JSON.parse(String(init?.body));
    const batch = inputIds(init);
    if (batch.length > 50) throw Error('HubSpot property histories support at most 50 inputs');
    expect(path).toBe('/crm/v3/objects/companies/batch/read');
    expect(input.propertiesWithHistory).toEqual(['adobo_nivel_de_riesgo']);
    expect(input.properties).toContain('hubspot_owner_id');
    batches.push(batch);
    return { results: batch.map(company) };
  }) as typeof gateway;
  const rows = await readCompanies([...ids, ids[0]!, ids[50]!], request);
  expect(batches.map(batch => batch.length)).toEqual([50, 1]);
  expect(rows.map(row => row.id)).toEqual(ids);
  expect(new Set(rows.map(row => row.id)).size).toBe(51);
  expect(rows.every(row => row.propertiesWithHistory?.adobo_nivel_de_riesgo?.[0]?.value === 'Medio')).toBe(true);
  expect(rows.every(row => row.properties.hubspot_owner_id === 'owner')).toBe(true);
});

test('a missing final history batch rejects instead of returning a partial company portfolio', async () => {
  let calls = 0;
  const request = (async (_path: string, init?: RequestInit) => ({ results: ++calls === 1 ? inputIds(init).map(company) : [] })) as typeof gateway;
  await expect(readCompanies(ids, request)).rejects.toThrow('lectura incompleta');
  expect(calls).toBe(2);
});

test('duplicate, unexpected and explicitly failed company reads remain incomplete', async () => {
  for (const page of [
    { results: [company('1'), company('2'), company('1')] },
    { results: [company('1'), company('3')] },
    { results: [company('1'), company('2')], errors: [{}] },
    { results: [company('1'), company('2')], numErrors: 1 },
  ]) {
    const request = (async () => page) as typeof gateway;
    await expect(readCompanies(['1', '2'], request)).rejects.toThrow('lectura incompleta');
  }
});

test('an upstream failure on the final batch propagates unchanged', async () => {
  const failure = new Error('Native property-history request failed');
  let calls = 0;
  const request = (async (_path: string, init?: RequestInit) => {
    if (++calls === 2) throw failure;
    return { results: inputIds(init).map(company) };
  }) as typeof gateway;
  await expect(readCompanies(ids, request)).rejects.toBe(failure);
  expect(calls).toBe(2);
});
