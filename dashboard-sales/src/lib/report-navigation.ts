import { useCallback, useEffect, useState } from 'react';

export const REPORT_VIEWS = ['comercial', 'proyectos', 'avance-clientes', 'partners', 'equipo', 'crecimiento', 'comisiones', 'simulador', 'embudo', 'perdidos', 'calidad', 'diagnostico', 'pipeline', 'perfil-pipeline', 'contactabilidad', 'actividades', 'forecast', 'conversion', 'scenarios'] as const;
export type ReportView = typeof REPORT_VIEWS[number];
/** Keep the destination visible even while shared Pulse reports advance through server phases. */
const REPORT_LOADING_COPY: Record<ReportView, { label: string; lines: readonly [string, string] }> = {
  comercial: { label: 'Pipeline comercial', lines: ['Poniendo orden en el radar', 'Que no se escape ninguna oportunidad'] },
  proyectos: { label: 'Proyectos en curso', lines: ['Del papel a la cancha', 'Poniendo los hitos en fila'] },
  'avance-clientes': { label: 'Clientes', lines: ['Tomándole el pulso a tus cuentas', 'Pasando lista a la cartera'] },
  partners: { label: 'Negocios de partners', lines: ['El poder de las buenas alianzas', 'Juntando fuerzas comerciales'] },
  equipo: { label: 'Rendimiento del equipo', lines: ['Preparando el marcador', 'Cada esfuerzo cuenta'] },
  crecimiento: { label: 'Expansión y venta nueva', lines: ['Separando conquistas de terreno ganado', 'Afinando el radar de crecimiento'] },
  comisiones: { label: 'Comisiones', lines: ['Sacando la calculadora', 'Las buenas noticias vienen en USD'] },
  simulador: { label: 'Simulador de cuota', lines: ['Probando el futuro sin viajar en el tiempo', 'Jugando con los números, no con el CRM'] },
  embudo: { label: 'Simulador de pipeline', lines: ['Probando la gravedad del embudo', 'Ensayando el próximo movimiento'] },
  perdidos: { label: 'Negocios perdidos', lines: ['Ni una derrota sin aprendizaje', 'CSI: pipeline comercial'] },
  calidad: { label: 'Calidad comercial', lines: ['Con lupa, no con bola de cristal', 'Afinando el oído comercial'] },
  diagnostico: { label: 'Diagnóstico comercial', lines: ['Prendiendo el escáner', 'Hora de mirar debajo del capó'] },
  pipeline: { label: 'Generación de pipeline', lines: ['De reuniones a oportunidades', 'Siguiendo el rastro de los negocios'] },
  'perfil-pipeline': { label: 'Perfil e ICP', lines: ['Buscando el cliente ideal, sin Tinder', 'Afinando la puntería comercial'] },
  contactabilidad: { label: 'Contactabilidad', lines: ['¿Hola? ¿Me escuchas?', 'Siguiendo las señales de contacto'] },
  actividades: { label: 'Actividades por deal', lines: ['Cada llamada cuenta', 'Poniendo el seguimiento bajo la lupa'] },
  forecast: { label: 'Forecast y prioridades', lines: ['Menos bola de cristal, más datos', 'Ordenando las cartas del próximo cierre'] },
  conversion: { label: 'Conversión del pipeline', lines: ['Del interés al sí, quiero', 'Midiendo la distancia al cierre'] },
  scenarios: { label: 'Simulaciones de escenarios', lines: ['Abriendo el multiverso comercial', '¿Y si cerramos ese deal?'] },
};
export function reportLoadingMessage(view: ReportView, phase?: string, variant: 0 | 1 = 0): string {
  const { label, lines } = REPORT_LOADING_COPY[view];
  const destination = `${label} · ${lines[variant]}`;
  const detail = phase?.trim();
  return detail ? `${destination} · ${detail}` : destination;
}

const KEY = 'adereso_report_view_v1';
const DEFAULT_REPORT_VIEW = 'comercial';
const HUB_DASHBOARD_ENTER = 'adereso:dashboard-enter/v1';
export const ACTIVE_IMPLEMENTATIONS_ID = 'project-delivery-title';
export const ACTIVE_IMPLEMENTATIONS_HASH = '#' + ACTIVE_IMPLEMENTATIONS_ID;
export const WON_SERVICE_ID = 'ganados-servicio';
export const WON_SERVICE_HASH = '#' + WON_SERVICE_ID;
export const COMMISSIONS_HASH = '#comisiones';

function reportViewForHash(hash: string): ReportView | undefined {
  if (hash === ACTIVE_IMPLEMENTATIONS_HASH) return 'proyectos';
  if (hash === WON_SERVICE_HASH) return 'comercial';
  if (hash === COMMISSIONS_HASH) return 'comisiones';
  return undefined;
}

export function canShowReport(view: ReportView, canViewCommissions: boolean): boolean {
  return view !== 'comisiones' || canViewCommissions;
}

function permittedView(view: ReportView, defaultView: ReportView, canViewCommissions: boolean): ReportView {
  return canShowReport(view, canViewCommissions) ? view : canShowReport(defaultView, canViewCommissions) ? defaultView : DEFAULT_REPORT_VIEW;
}

export function readReportView(embedded = false, hash = typeof window === 'undefined' ? '' : window.location.hash, defaultView: ReportView = DEFAULT_REPORT_VIEW, canViewCommissions = false): ReportView {
  const linkedView = reportViewForHash(hash);
  if (linkedView) return permittedView(linkedView, defaultView, canViewCommissions);
  if (embedded || defaultView !== DEFAULT_REPORT_VIEW) return permittedView(defaultView, DEFAULT_REPORT_VIEW, canViewCommissions);
  try {
    const saved = sessionStorage.getItem(KEY);
    if (saved === 'avance-proyectos') return 'proyectos';
    return permittedView(REPORT_VIEWS.find(view => view === saved) ?? DEFAULT_REPORT_VIEW, defaultView, canViewCommissions);
  } catch { return DEFAULT_REPORT_VIEW; }
}

export function saveReportView(view: ReportView) {
  try { sessionStorage.setItem(KEY, view); } catch { /* Navigation still works without storage. */ }
}

export function useReportView(embedded: boolean, defaultView: ReportView = DEFAULT_REPORT_VIEW, canViewCommissions = false) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(!embedded);
  // The Hub flag can arrive after hydration. Keep manual changes until the next entry.
  useEffect(() => { if (embedded) setSidebarCollapsed(false); }, [embedded]);
  const [selectedView, setView] = useState<ReportView>(() => readReportView(embedded, undefined, defaultView, canViewCommissions));
  const view = permittedView(selectedView, defaultView, canViewCommissions);
  const selectView = useCallback((requested: ReportView) => {
    const next = permittedView(requested, defaultView, canViewCommissions);
    const linkedView = reportViewForHash(window.location.hash);
    if (linkedView && next !== linkedView) {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
    if (!embedded) saveReportView(next);
    setView(next);
  }, [embedded, defaultView, canViewCommissions]);

  useEffect(() => {
    if (!canViewCommissions && (selectedView === 'comisiones' || window.location.hash === COMMISSIONS_HASH)) selectView(defaultView);
  }, [canViewCommissions, selectedView, defaultView, selectView]);

  useEffect(() => {
    const onHashChange = () => {
      const linkedView = reportViewForHash(window.location.hash);
      if (!linkedView) return;
      selectView(linkedView);
      if (linkedView === 'proyectos' || linkedView === 'comisiones') {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [selectView]);

  useEffect(() => {
    if (!embedded || window.parent === window) return;
    const onHubEntry = (event: MessageEvent) => {
      if (event.source !== window.parent || event.origin !== window.location.origin || event.data?.type !== HUB_DASHBOARD_ENTER) return;
      setSidebarCollapsed(false);
      selectView(defaultView);
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('message', onHubEntry);
    return () => window.removeEventListener('message', onHubEntry);
  }, [embedded, selectView, defaultView]);

  useEffect(() => {
    if (!embedded || window.parent === window) return;
    window.parent.postMessage({ type: 'adereso:usage/v1', source: 'dashboard', kind: 'dashboard_view', target: view }, window.location.origin);
  }, [embedded, view]);

  return [view, selectView, sidebarCollapsed, setSidebarCollapsed] as const;
}

/** These views reuse one mounted Pulse report, its filters and its query cache. */
const PULSE_SECTIONS = { comercial: 'general', proyectos: 'proyectos', comisiones: 'comisiones', embudo: 'embudo', pipeline: 'pipeline', 'perfil-pipeline': 'perfil-pipeline', actividades: 'actividades', forecast: 'forecast', conversion: 'conversion', scenarios: 'scenarios' } as const;
export type PulseSection = typeof PULSE_SECTIONS[keyof typeof PULSE_SECTIONS];
export function isPulseReportView(view: ReportView): view is keyof typeof PULSE_SECTIONS {
  return Object.prototype.hasOwnProperty.call(PULSE_SECTIONS, view);
}
export function pulseSectionForView(view: ReportView): PulseSection {
  return isPulseReportView(view) ? PULSE_SECTIONS[view] : 'general';
}
export const PULSE_FOCUS_PAGES = [
  { id: 'actividades', title: 'Actividades por deal', description: 'Correos, WhatsApp, llamadas y reuniones en la cartera activa y antes del cierre.' },
  { id: 'pipeline', title: 'Generación de pipeline', description: 'Generación, reuniones y avance de oportunidades.' },
  { id: 'perfil-pipeline', title: 'Perfil e ICP', description: 'Cruza tamaño de empresa, ICP, estado y productos de los negocios que entraron al pipeline o tuvieron reuniones.' },
  { id: 'forecast', title: 'Forecast y prioridades', description: 'Qué trabajar hoy, próximos cierres y calidad de la gestión.' },
  { id: 'conversion', title: 'Conversión del pipeline', description: 'Adquisición, conversión comercial, activación y churn por cohorte.' },
  { id: 'scenarios', title: 'Simulaciones de escenarios', description: 'Proyecciones guardadas y desviación frente al resultado real.' },
] as const;
export type PulseFocusView = typeof PULSE_FOCUS_PAGES[number]['id'];
