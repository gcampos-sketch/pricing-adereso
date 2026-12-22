import { expect, test } from 'bun:test';
import { serviceStartReconstruction, SERVICE_STARTED } from '../src/lib/client-progress';
import { atServiceStart } from '../src/lib/client-progress.server';

const readAt = Date.parse('2026-12-22T00:00:00Z');
const recordedAt = '2026-12-15T00:49:00Z';
const note = (day: string, status = 'Sin desarrollo') =>
  `Inicio de servicio · ${day} · ${status} · Alcance de prueba verificado. Reconstrucción cualitativa.`;
const version = <T extends string | null | undefined>(value: T, timestamp = recordedAt) => ({ value, timestamp });

test('the four qualitative handoff cases retain their exact start day, status and later native record time', () => {
  for (const [day, startedAt, status] of [
    ['18 feb 2026', '2026-02-18T20:53:00Z', 'Entrega posterior a la fecha prevista'],
    ['24 feb 2026', '2026-02-24T18:54:00Z', 'Entrega posterior a la fecha prevista'],
    ['13 nov 2026', '2026-11-13T19:59:00Z', 'Sin desarrollo'],
    ['1 dic 2026', '2026-12-01T16:34:00Z', 'Sin desarrollo'],
  ]) {
    const result = serviceStartReconstruction([version(note(day!, status))], startedAt!, readAt);
    expect(result).toMatchObject({ status, day: startedAt!.slice(0, 10), recordedAt: '2026-12-15T00:49:00.000Z',
      reason: 'Alcance de prueba verificado.', source: 'motivo_del_score_de_implementacion' });
  }
});

test('later reconstruction never replaces the score, reason or CS confirmation recorded at first service entry', () => {
  const startedAt = '2026-02-18T20:53:00Z';
  const result = atServiceStart({
    dealstage: [version(SERVICE_STARTED, startedAt)],
    score_de_salud_de_implementacion: [version('0', '2026-02-17T12:00:00Z'), version('90')],
    motivo_del_score_de_implementacion: [version('Motivo contemporáneo.', '2026-02-17T12:00:00Z'), version(note('18 feb 2026'))],
    estado_del_traspaso_a_cs: [version('Confirmación de prueba', '2026-02-17T12:00:00Z'), version('Cambio posterior')],
  }, readAt);
  expect(result).toMatchObject({ startHealth: '0/100', startHandoff: 'Confirmación de prueba',
    implementation: { score_de_salud_de_implementacion: '0', motivo_del_score_de_implementacion: 'Motivo contemporáneo.' },
    startReconstruction: { status: 'Sin desarrollo', recordedAt: '2026-12-15T00:49:00.000Z' } });
});

test('a recorded first E8 entry is required and a later re-entry cannot supply the reconstruction date', () => {
  expect(atServiceStart({ motivo_del_score_de_implementacion: [version(note('18 feb 2026'))] }, readAt)).toEqual({});
  const result = atServiceStart({ dealstage: [version(SERVICE_STARTED, '2026-02-18T20:53:00Z'), version(SERVICE_STARTED, '2026-03-01T12:00:00Z')],
    motivo_del_score_de_implementacion: [version(note('1 mar 2026'))] }, readAt);
  expect(result.startDay).toBe('2026-02-18');
  expect(result.startReconstruction).toBeNull();
  expect(result.startHealth).toBeNull();
});

test('contemporaneous notes and annotations with another start date, invalid dates or numeric states stay unknown', () => {
  const startedAt = '2026-02-18T20:53:00Z';
  for (const timestamp of ['2026-02-17T12:00:00Z', startedAt])
    expect(serviceStartReconstruction([version(note('18 feb 2026'), timestamp)], startedAt, readAt)).toBeNull();
  for (const value of [note('19 feb 2026'), note('31 feb 2026'), note('18 feb 2026', '95/100'), 'Estado actual: Sin desarrollo'])
    expect(serviceStartReconstruction([version(value)], startedAt, readAt)).toBeNull();
});

test('latest clearing or a newer unrelated assessment never resurrects an older reconstruction', () => {
  for (const value of [null, undefined, '', 'Evaluación actual sin reconstrucción histórica.'])
    expect(serviceStartReconstruction([version(note('18 feb 2026')), version(value, '2026-12-16T12:00:00Z')],
      '2026-02-18T20:53:00Z', readAt)).toBeNull();
});

test('conflicting latest versions fail closed while duplicate copies of one value remain usable', () => {
  const a = version(note('18 feb 2026'));
  const b = version(note('18 feb 2026', 'En preparación'));
  expect(serviceStartReconstruction([a, b], '2026-02-18T20:53:00Z', readAt)).toBeNull();
  expect(serviceStartReconstruction([b, a], '2026-02-18T20:53:00Z', readAt)).toBeNull();
  expect(serviceStartReconstruction([a, a], '2026-02-18T20:53:00Z', readAt)?.status).toBe('Sin desarrollo');
});

test('missing, invalid and future evidence does not establish a retrospective assessment', () => {
  const startedAt = '2026-02-18T20:53:00Z';
  expect(serviceStartReconstruction(undefined, startedAt, readAt)).toBeNull();
  expect(serviceStartReconstruction([version(note('18 feb 2026'), 'invalid')], startedAt, readAt)).toBeNull();
  expect(serviceStartReconstruction([version(note('18 feb 2026'), '2026-12-23T12:00:00Z')], startedAt, readAt)).toBeNull();
  expect(serviceStartReconstruction([version(note('18 feb 2026'))], 'invalid', readAt)).toBeNull();
  expect(serviceStartReconstruction([version(note('18 feb 2026'))], '2026-12-23T12:00:00Z', readAt)).toBeNull();
});

test('matching uses the commercial local start day rather than the UTC date', () => {
  expect(serviceStartReconstruction([version(note('17 feb 2026'))], '2026-02-18T01:00:00Z', readAt)?.day).toBe('2026-02-17');
  expect(serviceStartReconstruction([version(note('18 feb 2026'))], '2026-02-18T01:00:00Z', readAt)).toBeNull();
});
