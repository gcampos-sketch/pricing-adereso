import { describe, expect, test } from 'bun:test';
import { sankeyNodeTrend, sankeyTrendBins, sankeyTrendCurve, sankeyTrendQuarters, sankeyTrendSummary } from '../src/lib/sankey-trends';

describe('Sankey node trends', () => {
  test('uses comparable completed weeks across a quarter boundary', () => {
    const { cadence, bins } = sankeyTrendBins({ periods: ['2026-Q2'], readDay: '2026-04-15' });
    expect(cadence).toBe('semanal');
    expect(bins).toHaveLength(8);
    expect(bins[0]?.start).toBe('2026-02-16');
    expect(bins.at(-1)).toMatchObject({ start: '2026-04-06', end: '2026-04-13' });
    expect(sankeyTrendQuarters(bins)).toEqual(['2026-Q1', '2026-Q2']);
  });

  test('uses monthly precision for an annual view and honors past month and day filters', () => {
    const periods = ['2026-Q1', '2026-Q2', '2026-Q3', '2026-Q4'];
    const annual = sankeyTrendBins({ periods, readDay: '2026-12-03' });
    expect(annual.cadence).toBe('mensual');
    expect(annual.bins).toHaveLength(6);
    expect(annual.bins[0]?.start).toBe('2026-06-01');
    expect(annual.bins.at(-1)).toMatchObject({ start: '2026-11-01', end: '2026-12-01' });
    const october = sankeyTrendBins({ periods, month: '2026-10', readDay: '2026-12-03' });
    expect(october.cadence).toBe('semanal');
    expect(october.bins.at(-1)).toMatchObject({ start: '2026-10-19', end: '2026-10-26' });
    const selectedSunday = sankeyTrendBins({ periods, through: '2026-10-18', readDay: '2026-12-03' });
    expect(selectedSunday.bins.at(-1)?.end).toBe('2026-10-19');
  });

  test('counts each exact deal once per bin and across grouped values', () => {
    const { bins } = sankeyTrendBins({ periods: ['2026-Q4'], readDay: '2026-12-03' });
    const observations = [
      { row: 'Retail', id: '1', days: ['2026-11-23', '2026-11-25', '2026-11-21'] },
      { row: 'Salud', id: '1', days: ['2026-11-28'] },
      { row: 'Salud', id: '2', days: ['2026-11-29'] },
      { row: 'Educación', id: '3', days: ['2026-11-29'] },
      { row: 'Retail', id: '4', days: ['2026-11-30'] },
    ];
    const series = sankeyNodeTrend(bins, observations, row => row);
    expect(series(['Retail']).slice(-3).map(point => point.value)).toEqual([0, 1, 1]);
    expect(series(['Salud', 'Retail', 'Salud']).slice(-3).map(point => point.value)).toEqual([0, 1, 2]);
  });

  test('marks missing coverage as a gap and keeps covered zeros in the curve', () => {
    const { bins } = sankeyTrendBins({ periods: ['2026-Q4'], readDay: '2026-12-03' });
    const observedDays = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23'];
    const observations = [{ row: 'Salud', id: '1', days: ['2026-11-02', '2026-11-16', '2026-11-23'] }];
    const series = sankeyNodeTrend(bins, observations, row => row, { observedDays })(['Salud']);
    expect(series.slice(-5).map(point => point.value)).toEqual([null, 1, 0, 1, 1]);
    expect(sankeyTrendCurve(series, 70, 12).match(/[MC]/g)).toEqual(['M', 'C', 'C', 'C']);
    const missingMiddle = sankeyNodeTrend(bins, observations, row => row, { uncoveredDays: ['2026-11-09'] })(['Salud']);
    expect(missingMiddle.slice(-4).map(point => point.value)).toEqual([1, null, 1, 1]);
    expect(sankeyTrendCurve(missingMiddle, 70, 12).match(/M/g)).toHaveLength(2);
    expect(sankeyTrendSummary(missingMiddle)).toContain('sin cobertura');
  });
});
