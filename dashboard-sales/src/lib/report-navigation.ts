import { useCallback, useEffect, useState } from 'react';

export const REPORT_VIEWS = ['comercial', 'proyectos', 'avance-clientes', 'partners', 'equipo', 'crecimiento', 'comisiones', 'simulador', 'embudo', 'perdidos', 'calidad', 'diagnostico', 'pipeline', 'perfil-pipeline', 'contactabilidad', 'actividades', 'forecast', 'conversion', 'scenarios'] as const;
export type ReportView = typeof REPORT_VIEWS[number];
/** Keep the destination visible even while shared Pulse reports advance through server phases. */
const REPORT_LOADING_LABELS: Record<ReportView, string> = {
  comercial: 'vista general del pipeline',
  proyectos: 'proyectos en curso',
  'avance-clientes': 'clientes',
  partners: 'negocios de partners',
  equipo: 'rendimiento del equipo',
  crecimiento: 'expansión y venta nueva',
  comisiones: 'comisiones',
  simulador: 'simulador de cumplimiento de cuota',
  embudo: 'simulador de pipeline comercial',
  perdidos: 'negocios perdidos',
  calidad: 'calidad comercial',
  diagnostico: 'diagnóstico comercial',
  pipeline: 'generación de pipeline',
  'perfil-pipeline': 'perfil e ICP',
  contactabilidad: 'contactabilidad',
  actividades: 'actividades por deal',
  forecast: 'forecast y prioridades',
  conversion: 'conversión del pipeline',
  scenarios: 'simulaciones de escenarios',
};
export function reportLoadingMessage(view: ReportView, phase?: string): string {
  const destination = `Cargando ${REPORT_LOADING_LABELS[view]}`;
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
