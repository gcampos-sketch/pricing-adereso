import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { load } from 'cheerio';
import { ProjectDeliveryCard, ProjectPeople } from '../src/components/pulse/ProjectDeliveryView';
import { SERVICE_STARTED, type ClientProgressProject } from '../src/lib/client-progress';

const record = {
  stage: SERVICE_STARTED, ownerId: '82596016', owner: 'Agente', entries: {}, pm: 'PM de prueba',
  projectStatus: 'No requiere desarrollo', onboarding: null, handoff: null,
  delivery: { name: 'Test', stage: SERVICE_STARTED, csm: 'CS de prueba', products: [],
    onboarder: 'Equipo de prueba', onboardingStep: 'Capacitación I agendada' },
} as unknown as ClientProgressProject;

test('E8 y CS asignado no confirman la recepción ni el onboarding', () => {
  const $ = load(renderToStaticMarkup(<ProjectPeople record={record} />));
  expect($('dt').toArray().map(el => $(el).text())).toEqual(['AE','PM','Onboarder','CS']);
  expect($('dd').text()).toContain('Traspaso · Sin confirmar');
  expect($('dd').text()).toContain('Capacitación I agendada');
  expect($('dd').text()).toContain('No requiere desarrollo');
  expect($('.diio-origin')).toHaveLength(0);
});

test('Solo marca los estados vinculados a transcripciones, conservando el rol de KAM', () => {
  const $ = load(renderToStaticMarkup(<ProjectPeople record={{ ...record, ownerId: '91603512',
    onboarding: 'Completado con seguimiento', handoff: 'Condicionado',
    delivery: { ...record.delivery, advanceStatus: 'en_validacion' } }} />));
  expect($('dt').first().text()).toBe('KAM');
  expect($('dd:has(button.diio-origin)').toArray().map(el => $(el).text()))
    .toEqual(['En validación','Completado con seguimiento','Traspaso · Condicionado']);
  expect($('button[aria-label="Origen del dato · Diio"]')).toHaveLength(3);
});

test('El próximo paso prioriza al responsable indicado, sin atribuirle el pendiente ajeno', () => {
  const $ = load(renderToStaticMarkup(<ProjectDeliveryCard record={{ ...record, delivery: {
    ...record.delivery, nextParty: 'Cliente', customerPending: 'Validar datos', aderesoPending: 'Preparar entorno',
    blocker: 'Sin acceso'.repeat(120),
  } }} today="2026-12-13" meta={null}>{null}</ProjectDeliveryCard>));
  expect($('.cp-actions').text()).toContain('Validar datos');
  expect($('.cp-actions').text()).not.toContain('Preparar entorno');
  expect($('.project-delivery-excerpt')).toHaveLength(2);
  expect($('details[open]')).toHaveLength(0);
});
