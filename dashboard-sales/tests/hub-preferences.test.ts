import { test, expect } from 'bun:test';
import { matchesTool, readPreferences } from '../src/lib/hub-preferences';

test('search supports accents, aliases and mixed word order', () => {
  const pricing = { id: 'pricing', name: 'Pricing a tu medida', group: 'Para reunión' };
  expect(matchesTool('REUNION cotizador', pricing)).toBe(true);
  expect(matchesTool('forecast', pricing)).toBe(false);
  expect(matchesTool('', pricing)).toBe(true);
});
test('preferences are defensive and independent', () => {
  const saved = readPreferences('{"favorites":["wiki","wiki",42],"pinned":true}');
  expect([...saved.favorites]).toEqual(['wiki']);
  expect(saved.pinned).toBe(true);
  expect(readPreferences(null).favorites.size).toBe(0);
  expect(readPreferences('invalid').pinned).toBe(false);
});
