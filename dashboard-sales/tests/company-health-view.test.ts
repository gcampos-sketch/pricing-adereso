import { describe, expect, test } from 'bun:test';
import { companyHealthTone, compareCompanyHealth } from '../src/lib/company-health-view';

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
