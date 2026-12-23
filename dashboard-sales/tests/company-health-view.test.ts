import { describe, expect, test } from 'bun:test';
import { companySentimentIndicator, compareCompanySentiment, companyHealthTone, adoboRiskIndicator, compareCompanyHealth, compareCompanyList, type CompanyListSortRecord } from '../src/lib/company-health-view';

describe('native Diio company sentiment', () => {
  test('maps only known HubSpot selector values, not Diio numbers or health states', () => {
    expect(companySentimentIndicator('feliz')).toEqual({ label: 'Feliz', tone: 'ok', rank: 2 });
    expect(companySentimentIndicator('neutro')).toEqual({ label: 'Neutro', tone: 'warning', rank: 1 });
    expect(companySentimentIndicator('enojado')).toEqual({ label: 'Enojado', tone: 'critical', rank: 0 });
    for (const value of [undefined, null, '', '3', 'green', 'Feliz']) {
      expect(companySentimentIndicator(value)).toEqual({ label: 'Sin dato', tone: 'neutral', rank: null });
    }
  });
  test('sorts by sentiment with unknown last in both directions', () => {
    const values = ['neutro', '3', 'feliz', 'enojado'];
    expect([...values].sort((a,b) => compareCompanySentiment(a,b))).toEqual(['enojado','neutro','feliz','3']);
    expect([...values].sort((a,b) => compareCompanySentiment(a,b,true))).toEqual(['feliz','neutro','enojado','3']);
  });
});

describe('customer health board', () => {
  test('prioritizes Churn and Riesgo Fuga before healthy CS accounts', () => {
    const labels = ['Alto', 'Sin dato', 'Medio', 'Bajo', 'Riesgo Fuga', 'Churn'];
    expect(labels.sort((a, b) => compareCompanyHealth(a, b, 'cs')))
      .toEqual(['Churn', 'Riesgo Fuga', 'Bajo', 'Medio', 'Alto', 'Sin dato']);
    expect(companyHealthTone('Churn', 'cs')).toBe('churn');
    expect(companyHealthTone('Riesgo Fuga', 'cs')).toBe('flight-risk');
  });
  test('preserves independent Diio health and Adobo risk semantics', () => {
    expect(['Sana', 'Sin dato', 'Crítica', 'Requiere atención'].sort((a, b) => compareCompanyHealth(a, b, 'diio')))
      .toEqual(['Crítica', 'Requiere atención', 'Sana', 'Sin dato']);
    expect(['Bajo', 'Sin dato', 'Alto', 'Por validar', 'Medio'].sort((a, b) => compareCompanyHealth(a, b, 'adobo')))
      .toEqual(['Alto', 'Medio', 'Bajo', 'Por validar', 'Sin dato']);
    expect(companyHealthTone('Alto', 'cs')).toBe('ok');
    expect(companyHealthTone('Alto', 'adobo')).toBe('critical');
    expect(companyHealthTone('Riesgo Fuga', 'diio')).toBe('neutral');
    expect(companyHealthTone('Por validar', 'adobo')).toBe('neutral');
  });
});

describe('Adobo risk semaphore', () => {
  test('uses the native risk selector and remains neutral for unknown/unvalidated status', () => {
    expect(adoboRiskIndicator('Bajo')).toEqual({ label: 'Riesgo bajo', tone: 'ok' });
    expect(adoboRiskIndicator('Medio')).toEqual({ label: 'Riesgo medio', tone: 'warning' });
    expect(adoboRiskIndicator('Alto')).toEqual({ label: 'Riesgo alto', tone: 'critical' });
    expect(adoboRiskIndicator('Por validar')).toEqual({ label: 'Por validar', tone: 'neutral' });
    expect(adoboRiskIndicator(undefined)).toEqual({ label: 'Sin dato', tone: 'neutral' });
    expect(adoboRiskIndicator('Texto no reconocido').tone).toBe('neutral');
  });
});

describe('customer list ordering', () => {
  const row = (name: string, cs: string, diio: string, adobo: string, score?: string, pinned = false): CompanyListSortRecord =>
    ({ name, pinned, health: { cs, diio, adobo }, score: score ?? null });
  const rows = [
    row('Alpha', 'Alto', 'Sana', 'Bajo', '90/100'),
    row('Bravo', 'Churn', 'Sin dato', 'Alto', '10/100'),
    row('Charlie', 'Riesgo Fuga', 'Crítica', 'Medio', '25,5/100'),
    row('Delta', 'Sin dato', 'Sin dato', 'Por validar'),
    row('Echo', 'Alto', 'Sana', 'Bajo', '100/100', true),
    row('Aardvark', 'Bajo', 'Crítica', 'Alto', '10/100'),
  ];
  const names = (sort: Parameters<typeof compareCompanyList>[2]) => [...rows].sort((a,b) => compareCompanyList(a,b,sort)).map(r => r.name);

  test('supports alphabetical and source-specific priorities without moving pins or deleting rows', () => {
    expect(names('name-asc')).toEqual(['Echo', 'Aardvark', 'Alpha', 'Bravo', 'Charlie', 'Delta']);
    expect(names('name-desc')).toEqual(['Echo', 'Delta', 'Charlie', 'Bravo', 'Alpha', 'Aardvark']);
    expect(names('cs-critical')).toEqual(['Echo', 'Bravo', 'Charlie', 'Aardvark', 'Alpha', 'Delta']);
    expect(names('diio-critical')).toEqual(['Echo', 'Aardvark', 'Charlie', 'Alpha', 'Bravo', 'Delta']);
    expect(names('adobo-critical')).toEqual(['Echo', 'Aardvark', 'Bravo', 'Charlie', 'Alpha', 'Delta']);
  });
  test('reverses known health ranks but keeps unvalidated/missing data last', () => {
    expect(names('cs-healthy')).toEqual(['Echo', 'Alpha', 'Aardvark', 'Charlie', 'Bravo', 'Delta']);
    expect(names('adobo-healthy')).toEqual(['Echo', 'Alpha', 'Charlie', 'Aardvark', 'Bravo', 'Delta']);
    expect(names('diio-healthy')).toEqual(['Echo', 'Alpha', 'Aardvark', 'Charlie', 'Bravo', 'Delta']);
  });
  test('sorts only well-formed scores numerically in both directions, missing last', () => {
    expect(names('score-asc')).toEqual(['Echo', 'Aardvark', 'Bravo', 'Charlie', 'Alpha', 'Delta']);
    expect(names('score-desc')).toEqual(['Echo', 'Alpha', 'Charlie', 'Aardvark', 'Bravo', 'Delta']);
    const invalid = row('Invalid', 'Alto', 'Sana', 'Bajo', '101/100');
    expect(compareCompanyList(invalid, rows[0]!, 'score-desc')).toBeGreaterThan(0);
  });
});
