export const DIIO_USE_CASES = 'diio_caso_de_uso_alternativas';
export const NO_CASE = 'Sin caso registrado';
export type CaseDeal = { diio?: DiioSummary; useCases?: string | null };

// HubSpot separates checkbox values with semicolons. Commas belong to the option.
export function caseValues(deal: CaseDeal): string[] {
  return [...new Set((deal.useCases ?? '').split(';').map(value => value.trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'es'));
}

export function caseCombination(deal: CaseDeal) {
  return caseValues(deal).join(' + ') || NO_CASE;
}

export function matchesCase(deal: CaseDeal, selected: string) {
  if (!selected) return true;
  const axis = axes.find(key => key !== 'cases' && selected.startsWith(analysisLabels[key] + ' · '));
  if (axis) {
    const values = axisValues(deal, axis);
    return (values.length ? values : ['Sin dato']).some(value => filterValue(axis, value) === selected);
  }
  const values = caseValues(deal);
  return selected === NO_CASE ? !values.length : values.includes(selected);
}

// Individual case cohorts overlap. Never add their counts or amounts to get a total.
export function caseGroups<T extends CaseDeal & { id: string }>(deals: readonly T[], axis: Axis = 'cases') {
  const unique = new Map(deals.map(deal => [deal.id, deal]));
  const groups = new Map<string, T[]>();
  const missing = axis === 'cases' ? NO_CASE : 'Sin dato';
  let multiple = 0;
  for (const deal of unique.values()) {
    const values = axisValues(deal, axis);
    if (values.length > 1) multiple++;
    for (const name of values.length ? values : [missing]) {
      const group = groups.get(name) ?? [];
      group.push(deal);
      groups.set(name, group);
    }
  }
  const rows = [...groups].map(([name, members]) => ({ name, members }))
    .sort((a, b) => Number(a.name === missing) - Number(b.name === missing) ||
      b.members.length - a.members.length || a.name.localeCompare(b.name, 'es'));
  return { rows, multiple, total: unique.size, known: unique.size - (groups.get(missing)?.length ?? 0) };
}

export const spicedFields = {
  spiced_situation: 'Situación', spiced_pain: 'Dolor', spiced_impact: 'Impacto',
  spiced_critical_event: 'Evento crítico', spiced_decision: 'Decisión',
};
export const kpiFields = {
  cual_es_el_kpi_que_desean_impactar_: 'KPI', metrica_de_exito: 'Métrica de éxito',
  linea_base_del_kpi: 'Línea base', meta_del_kpi: 'Meta', resultado_actual_del_kpi: 'Resultado actual',
};
export const discoveryFields = {
  diio_caso_de_uso: 'Caso de uso descrito', [DIIO_USE_CASES]: 'Casos seleccionados',
  canales_a_conectar: 'Canales a conectar', cantidad_de_tickets: 'Conversaciones base',
};
export const deliveryFields = {
  sspp_estado_del_avance: 'Estado operativo del proyecto',
  sspp_avance_verificado_y_proximo_hito: 'Avance verificado y próximo hito',
  sspp_de_quien_depende_el_proximo_avance: 'De quién depende el próximo avance',
  sspp_fecha_de_salida_a_produccion_en_riesgo: 'Fecha de salida a producción en riesgo',
  sspp_motivo_del_riesgo_o_bloqueo: 'Motivo del riesgo o bloqueo',
  sspp_pendientes_de_adereso: 'Pendientes de Adereso', sspp_pendientes_del_cliente: 'Pendientes del cliente',
  diio_status_puesta_en_marcha_proyecto: 'Viabilidad de salida a producción',
  diio_motivo_status_puesta_en_marcha: 'Motivo de viabilidad',
  diio_resultado_onboarding: 'Resultado de onboarding', estado_del_traspaso_a_cs: 'Estado del traspaso a CS',
};
export const companyFields = {
  adopcion_observada: 'Adopción observada', diio_incidencia_critica: 'Incidencia crítica',
  diio_ultimo_motivo_incidencia_critica: 'Último motivo de incidencia', senal_de_retencion: 'Señal de retención',
  motivo_riesgo: 'Motivo de riesgo', plan_accion_riesgo: 'Plan de acción',
};
export const companyOpportunityFields = {
  diio__salud_de_la_cuenta_estado: 'Salud de la cuenta',
  diio__tendencia_de_salud: 'Tendencia',
  diio__probabilidad_de_retencion: 'Probabilidad de retención',
  diio__potencial_de_expansion: 'Potencial de expansión',
  diio__riesgos_criticos_abiertos: 'Riesgos críticos abiertos',
  diio__dias_con_riesgo_abierto: 'Días con riesgo abierto',
  diio__pendientes_vencidos_de_adereso: 'Vencidos de Adereso',
  diio__pendientes_vencidos_del_cliente: 'Vencidos del cliente',
  diio__ultima_actualizacion: 'Actualización de Diio',
  diio__resumen_de_la_relacion: 'Resumen de la relación',
};

export const analysisFields = [...Object.keys(discoveryFields), ...Object.keys(spicedFields), ...Object.keys(kpiFields)];
export type PropertyMap = Record<string, string | null | undefined>;
export type DiioSummary = {
  channels: string | null; volume: number | null; spiced: number;
  hasEvent: boolean; hasCaseText: boolean; kpi: string;
};
export function kpiStatus(p: PropertyMap) {
  const has = (key: string) => Boolean(p[key]?.trim());
  if (!Object.keys(kpiFields).some(has)) return 'Sin KPI registrado';
  if (!has('cual_es_el_kpi_que_desean_impactar_') && !has('metrica_de_exito')) return 'Falta definir KPI';
  if (!has('linea_base_del_kpi') || !has('meta_del_kpi')) return 'Falta base o meta';
  return has('resultado_actual_del_kpi') ? 'Con resultado' : 'Sin resultado actual';
}
// Narrative values stay out of shared report snapshots. Presence is not a quality score.
export function diioSummary(p: PropertyMap): DiioSummary {
  const raw = p['cantidad_de_tickets']?.trim();
  return {
    channels: p['canales_a_conectar']?.trim() || null,
    volume: raw && Number.isFinite(Number(raw)) && Number(raw) >= 0 ? Number(raw) : null,
    spiced: Object.keys(spicedFields).filter(key => p[key]?.trim()).length,
    hasEvent: Boolean(p['spiced_critical_event']?.trim()),
    hasCaseText: Boolean(p['diio_caso_de_uso']?.trim()), kpi: kpiStatus(p),
  };
}
export const analysisLabels = {
  cases: 'Caso de uso', channels: 'Canal', volume: 'Conversaciones base',
  spiced: 'Campos SPICED', event: 'Evento crítico', scope: 'Descripción del caso', kpi: 'Medición del KPI',
};
export type Axis = keyof typeof analysisLabels;
export const axes = Object.keys(analysisLabels) as Axis[];
export const channelLabel = (name: string) => name === 'WhatsApp' ? 'WhatsApp Chat (entrante)'
  : name === 'Correo electrónico' ? 'Correo (entrante)' : name;
export function axisValues(deal: CaseDeal, axis: Axis): string[] {
  if (axis === 'cases') return caseValues(deal);
  const d = deal.diio;
  if (!d) return [];
  switch (axis) {
    case 'channels': return caseValues({ useCases: d.channels }).map(channelLabel);
    case 'spiced': return [d.spiced + ' de 5 registrados'];
    case 'event': return [d.hasEvent ? 'Con evento registrado' : 'Sin evento registrado'];
    case 'scope': return [d.hasCaseText ? 'Con descripción' : 'Sin descripción'];
    case 'kpi': return [d.kpi];
    case 'volume': return d.volume === null ? [] : [d.volume === 0 ? '0' : d.volume < 1000 ? 'Menos de 1.000' :
      d.volume < 5000 ? '1.000 a <5.000' : d.volume < 10000 ? '5.000 a <10.000' : '10.000 o más'];
  }
}
export function axisLabel(deal: CaseDeal, axis: Axis) {
  return axisValues(deal, axis).join(' + ') || (axis === 'cases' ? NO_CASE : 'Sin dato');
}
export const filterValue = (axis: Axis, value: string) => axis === 'cases' ? value : analysisLabels[axis] + ' · ' + value;
