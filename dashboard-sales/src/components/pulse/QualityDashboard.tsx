import { ExpandableCellText } from "./ExpandableCellText";
import { reportTitlePeriod } from "@/lib/report-title-scope";
import { ReportTitleScope } from "./ReportTitleScope";
import { AdoboQuality } from "./AdoboQuality";
import { qualityScope } from "@/lib/adobo-quality";
import { useMemo, useState } from "react";
import { CompactFilterBar } from "./FilterBar";
import { SectionTitle, useAgo } from "./insights-shared";
import { COACHING_ACTIONS } from "@/lib/coaching-types";
import type { CoachingReport, CoachingRow } from "@/lib/coaching-types";
import { roleOfOwner } from "@/lib/owner-roles";
import { setCoachingStatus } from "@/lib/pulse.functions";

const NO_APLICA = "no_aplica";

function fmtDate(iso: string | null) {
  if (!iso) return "Sin fecha";
  return new Date(iso).toLocaleDateString("es-CL", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  });
}

/** lunes de la semana ISO de una fecha */
function weekStart(iso: string) {
  const date = new Date(iso);
  const day = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - day);
  date.setUTCHours(0, 0, 0, 0);
  return date.toISOString().slice(0, 10);
}

function Card({
  label,
  value,
  note,
  tone = "neutral",
}: {
  label: string;
  value: string;
  note?: string;
  tone?: string;
}) {
  return (
    <div className="metric" data-tone={tone}>
      <span className="metric-label">{label}</span>
      <strong className="metric-value">{value}</strong>
      {note ? <span className="metric-note">{note}</span> : null}
    </div>
  );
}

/** barras simples reutilizando el estilo de plan-bars */
function CountBars({ data }: { data: { key: string; label: string; value: number }[] }) {
  const max = Math.max(...data.map((item) => item.value), 1);
  if (!data.length) return <div className="empty-state">Sin datos en el rango.</div>;
  return (
    <div className="plan-bars hbars">
      {data.map((item) => (
        <div key={item.key} className="plan-bar">
          <span className="plan-bar-label">{item.label}</span>
          <span className="plan-bar-track">
            <span
              className="plan-bar-fill"
              data-tone={item.key === NO_APLICA ? "neutral" : "warning"}
              style={{ width: `${Math.max(2, (item.value / max) * 100)}%` }}
            />
          </span>
          <span className="plan-bar-value">{item.value}</span>
        </div>
      ))}
    </div>
  );
}

export function QualityDashboard({
  report,
  onRefresh,
  isRefreshing,
  tabs,
  role = "all",
  onRole,
}: {
  report: CoachingReport;
  onRefresh: () => void;
  isRefreshing: boolean;
  tabs: React.ReactNode;
  role?: "all" | "AE" | "KAM";
  onRole?: (value: "all" | "AE" | "KAM") => void;
}) {
  const ago = useAgo(report.generatedAt);
  const [qualityView, setQualityView] = useState<'health'|'coverage'|'meetings'>('health');
  const [year, setYear] = useState(report.years[0] ?? String(new Date().getUTCFullYear()));
  const [quarter, setQuarter] = useState("all");
  const [ownerId, setOwnerId] = useState("team");
  const [typeTab, setTypeTab] = useState<
    "todos" | "Tipo A" | "Tipo B" | "Tipo C" | "Sin tipo verificado"
  >("todos");
  const [actionTab, setActionTab] = useState<"pendientes" | "abordados">("pendientes");
  const [saving, setSaving] = useState<string | null>(null);
  const [local, setLocal] = useState<Record<string, "pendiente" | "abordado">>({});
  const [stageFilter, setStageFilter] = useState<string[]>([]);

  const adoboDeals = useMemo(() => qualityScope(report.adoboDeals ?? [], ownerId, role, stageFilter), [report.adoboDeals,ownerId,role,stageFilter]);
  const roleOwnerOptions = useMemo(
    () =>
      report.owners
        .filter((owner) => role === "all" || roleOfOwner(owner.id) === role)
        .map((owner) => [owner.id, owner.name] as [string, string])
        .concat(role === 'all' ? [...new Map((report.adoboDeals ?? []).filter(d => !report.owners.some(o => o.id === d.ownerId)).map(d => [d.ownerId || '__unassigned', d.owner || 'Sin comercial'] as [string,string])).entries()] : []),
    [report.owners, report.adoboDeals, role],
  );

  const titlePeriod = reportTitlePeriod(year, quarter, report.years[0] ?? year);
  const titleOwner = roleOwnerOptions.find(([id]) => id === ownerId)?.[1];

  const scoped = useMemo(() => {
    return (report.evidenceVersion === "coaching-evidence/v3" ? report.rows : []).filter((row) => {
      if (role !== "all" && roleOfOwner(row.ownerId) !== role) return false;
      if (ownerId !== "team" && row.ownerId !== (ownerId === "__unassigned" ? "" : ownerId)) return false;
      if (stageFilter.length && !stageFilter.includes(row.stage)) return false;
      if (!row.date) return quarter === "all" && year === report.years[0];
      if (row.date.slice(0, 4) !== year) return false;
      if (quarter !== "all") {
        const month = Number(row.date.slice(5, 7));
        if (Math.floor((month - 1) / 3) + 1 !== Number(quarter)) return false;
      }
      return true;
    });
  }, [
    report.rows,
    report.years,
    report.evidenceVersion,
    ownerId,
    year,
    quarter,
    stageFilter,
    role,
  ]);

  const currentSnapshots = (report.snapshots ?? []).filter(
    (row) =>
      (role === "all" || roleOfOwner(row.ownerId) === role) &&
      (ownerId === "team" || row.ownerId === (ownerId === "__unassigned" ? "" : ownerId)) &&
      (!stageFilter.length || stageFilter.includes(row.stage)) &&
      (!row.date
        ? quarter === "all" && year === report.years[0]
        : row.date.slice(0, 4) === year &&
          (quarter === "all" ||
            Math.floor((Number(row.date.slice(5, 7)) - 1) / 3) + 1 === Number(quarter))),
  );

  const handleRole = (item: "all" | "AE" | "KAM") => {
    onRole?.(item);
    setOwnerId("team");
  };

  const rows = useMemo(
    () => (typeTab === "todos" ? scoped : scoped.filter((row) => row.meetingType === typeTab)),
    [scoped, typeTab],
  );

  const status = (row: CoachingRow) => local[row.eventKey] ?? row.status;

  const gaps = rows.filter((row) => row.categoryKey !== NO_APLICA);
  const noAplica = rows.length - gaps.length;
  const byCategory = report.categories.map((cat) => ({
    key: cat.key,
    label: cat.label,
    value: rows.filter((row) => row.categoryKey === cat.key).length,
  }));
  const focus = [...byCategory]
    .filter((item) => item.key !== NO_APLICA)
    .sort((a, b) => b.value - a.value)[0];

  const weekly = useMemo(() => {
    const map = new Map<string, { total: number; gaps: number }>();
    for (const row of rows) {
      if (!row.date) continue;
      const key = weekStart(row.date);
      const entry = map.get(key) ?? { total: 0, gaps: 0 };
      entry.total += 1;
      if (row.categoryKey !== NO_APLICA) entry.gaps += 1;
      map.set(key, entry);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-8);
  }, [rows]);
  const weeklyMax = Math.max(...weekly.map(([, item]) => item.total), 1);

  const actionable = gaps.filter((row) =>
    actionTab === "pendientes" ? status(row) === "pendiente" : status(row) === "abordado",
  );
  const openCount = gaps.filter((row) => status(row) === "pendiente").length;
  const doneCount = gaps.length - openCount;

  async function toggle(row: CoachingRow) {
    const next = status(row) === "abordado" ? "pendiente" : "abordado";
    setSaving(row.eventKey);
    try {
      await setCoachingStatus({ data: { eventKey: row.eventKey, status: next } });
      setLocal((current) => ({ ...current, [row.eventKey]: next }));
    } catch (error) {
      console.error(error);
    } finally {
      setSaving(null);
    }
  }

  return (
    <main className="pulse-main">
      {tabs}
      <header className="team-header">
        <div>
          <h1 className="pulse-h1">
            Calidad Comercial
            <ReportTitleScope period={titlePeriod} owner={titleOwner} />
          </h1>
          <div className="eyebrow" style={{ marginTop: 16 }}>
            Adobo · salud comercial, reuniones y cobertura de evidencia
          </div>
        </div>
      </header>

      <CompactFilterBar
        years={report.years}
        quarters={["1", "2", "3", "4"]}
        owners={roleOwnerOptions}
        year={year}
        quarter={quarter}
        ownerId={ownerId}
        stages={stageFilter}
        onYear={setYear}
        onQuarter={setQuarter}
        onOwner={setOwnerId}
        onStages={setStageFilter}
        role={role}
        onRole={handleRole}
        ago={ago}
        isRefreshing={isRefreshing}
        onRefresh={onRefresh}
        label="Filtros de calidad comercial"
      />

      <nav className="aq-tabs" aria-label="Vistas de calidad comercial">{([
        ['health','Salud comercial'],['meetings','Reuniones y coaching'],['coverage','Cobertura y vigencia']
      ] as const).map(([key,label]) => <button key={key} aria-current={qualityView===key?'page':undefined} onClick={()=>setQualityView(key)}>{label}</button>)}</nav>
      {qualityView !== 'meetings' ? report.adoboVersion === 'adobo-quality/v1' ? <AdoboQuality deals={adoboDeals} readAt={report.generatedAt} view={qualityView} year={year} quarter={quarter}/> : <p role="status">Esta copia aún no incluye el inventario Adobo completo. Actualiza el reporte.</p> : <>
      <aside className="coaching-coverage" role="status">
        <strong>Histórico parcial · {report.coverage?.source ?? "pendiente de verificar"}</strong>
        <p>
          {report.coverage?.note ??
            "Actualiza el reporte para verificar las fuentes del histórico."}
        </p>
        {report.coverage ? (
          <small>
            {report.coverage.verified} eventos corroborados · {report.coverage.pending} por
            corroborar · {report.coverage.legacyRows} registros antiguos separados
            {report.coverage.firstDate && report.coverage.lastDate
              ? ` · evidencia desde ${fmtDate(report.coverage.firstDate)} hasta ${fmtDate(report.coverage.lastDate)}`
              : ""}
          </small>
        ) : null}
        {report.coverage?.pendingReasons?.length ? (
          <details className="coaching-pending-reasons">
            <summary>Ver motivos pendientes de corroboración</summary>
            <ul>
              {report.coverage.pendingReasons.map((item) => (
                <li key={item.reason}>
                  {item.reason} · {item.count}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </aside>
      <SectionTitle note="Solo coaching corroborado · filtros actuales del informe">
        Indicadores
      </SectionTitle>
      <section className="grid-4">
        <Card
          label="Reuniones con coaching verificado"
          value={String(rows.length)}
          note="Cada ID de reunión cuenta una vez"
        />
        <Card
          label="Sin mejora detectada"
          value={rows.length ? `${Math.round((noAplica / rows.length) * 100)}%` : "—"}
          note={`${noAplica} de ${rows.length} eventos de coaching recuperados; no es una tasa de todas las reuniones`}
          tone="success"
        />
        <Card
          label="Gaps reales"
          value={String(gaps.length)}
          note="Reuniones con oportunidad concreta"
          tone={gaps.length ? "warning" : "neutral"}
        />
        <Card
          label="Principal foco"
          value={focus && focus.value ? focus.label : "Sin foco"}
          note={focus && focus.value ? `${focus.value} reuniones` : "No hay gaps en el rango"}
        />
      </section>

      <SectionTitle note="Distribución y evolución de las categorías">Lectura cuanti</SectionTitle>
      <nav className="tabs" aria-label="Tipo de reunión">
        {(["todos", "Tipo A", "Tipo B", "Tipo C", "Sin tipo verificado"] as const).map((item) => (
          <button
            key={item}
            type="button"
            className="tab"
            data-active={typeTab === item}
            onClick={() => setTypeTab(item)}
          >
            {item === "todos" ? "Todos" : item}
          </button>
        ))}
      </nav>
      <div className="split-2" style={{ marginTop: 16 }}>
        <div className="rep-chart">
          <span className="metric-label">Reuniones por categoría</span>
          <div style={{ marginTop: 12 }}>
            <CountBars data={byCategory} />
          </div>
        </div>
        <div className="rep-chart">
          <span className="metric-label">Evolución semanal</span>
          {weekly.length ? (
            <div className="cq-weeks">
              {weekly.map(([week, item]) => (
                <div
                  key={week}
                  className="cq-week"
                  title={`${item.gaps} gaps de ${item.total} reuniones`}
                >
                  <span
                    className="cq-week-bar"
                    style={{ height: `${(item.total / weeklyMax) * 100}%` }}
                  >
                    <span
                      className="cq-week-gap"
                      style={{ height: `${item.total ? (item.gaps / item.total) * 100 : 0}%` }}
                    />
                  </span>
                  <span className="cq-week-label">{fmtDate(`${week}T00:00:00.000Z`)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ marginTop: 12 }}>
              Sin reuniones con fecha en el rango.
            </div>
          )}
        </div>
      </div>

      <SectionTitle note="Reunión por reunión, con la evidencia registrada">
        Vista cualí
      </SectionTitle>
      <div className="table-wrap">
        <table className="pulse-table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Comercial</th>
              <th>Tipo</th>
              <th>Negocio</th>
              <th>Categoría</th>
              <th>Evidencia</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 60).map((row) => (
              <tr key={row.eventKey}>
                <td>{fmtDate(row.date)}</td>
                <td>{row.ownerName}</td>
                <td>
                  {row.meetingUrl ? (
                    <a
                      href={row.meetingUrl}
                      target="_blank"
                      rel="noreferrer"
                      title={row.classification}
                    >
                      {row.meetingType} ↗
                    </a>
                  ) : (
                    row.meetingType
                  )}
                </td>
                <td>
                  <a
                    href={`https://app.hubspot.com/contacts/23480943/deal/${row.dealId}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {row.dealName} ↗
                  </a>
                  {row.dealArchived ? <small className="coaching-snapshot-meta">Archivado · histórico</small> : null}
                </td>
                <td>{row.categoryLabel}</td>
                <td className="cq-evidence">
                  {row.evidence ? <ExpandableCellText text={row.evidence} label="Evidencia" /> : "Sin evidencia registrada"}
                </td>
              </tr>
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={6}>
                  Sin coaching corroborado en este rango; no significa que no se hayan realizado
                  reuniones.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <SectionTitle note="Gaps reales convertidos en acciones de coaching">
        Accionables
      </SectionTitle>
      <section className="grid-4">
        <Card
          label="Accionables abiertos"
          value={String(openCount)}
          tone={openCount ? "warning" : "success"}
        />
        <Card
          label="Abordados"
          value={`${doneCount}/${gaps.length}`}
          note="Marcados como trabajados"
        />
        <Card
          label="Próximo foco"
          value={focus && focus.value ? focus.label : "Sin foco"}
          note="Categoría con más gaps"
        />
      </section>
      <nav className="tabs" style={{ marginTop: 16 }} aria-label="Estado del accionable">
        {(["pendientes", "abordados"] as const).map((item) => (
          <button
            key={item}
            type="button"
            className="tab"
            data-active={actionTab === item}
            onClick={() => setActionTab(item)}
          >
            {item === "pendientes" ? "Pendientes" : "Abordados"}
          </button>
        ))}
      </nav>
      <div className="table-wrap" style={{ marginTop: 12 }}>
        <table className="pulse-table">
          <thead>
            <tr>
              <th>Estado</th>
              <th>Comercial</th>
              <th>Categoría</th>
              <th>Acción sugerida</th>
              <th>Negocio</th>
              <th>Cierre</th>
            </tr>
          </thead>
          <tbody>
            {actionable.slice(0, 60).map((row) => (
              <tr key={row.eventKey}>
                <td>
                  <button
                    type="button"
                    className="tab"
                    disabled={!row.persisted || saving === row.eventKey}
                    title={
                      !row.persisted
                        ? "Evento corroborado de la edición privada; no existe una fila editable en el registro de acciones"
                        : "Actualizar estado del coaching"
                    }
                    onClick={() => void toggle(row)}
                  >
                    {!row.persisted
                      ? "Solo lectura"
                      : status(row) === "abordado"
                        ? "Abordado"
                        : "Marcar abordado"}
                  </button>
                </td>
                <td>{row.ownerName}</td>
                <td>{row.categoryLabel}</td>
                <td className="cq-evidence">
                  {COACHING_ACTIONS[row.categoryKey] ?? "Revisar la evidencia con el comercial."}
                </td>
                <td>
                  <a
                    href={`https://app.hubspot.com/contacts/23480943/deal/${row.dealId}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {row.dealName} ↗
                  </a>
                  {row.dealArchived ? <small className="coaching-snapshot-meta">Archivado · histórico</small> : null}
                </td>
                <td>{row.closedAt ? fmtDate(row.closedAt) : fmtDate(row.date)}</td>
              </tr>
            ))}
            {!actionable.length ? (
              <tr>
                <td colSpan={6}>
                  {actionTab === "pendientes"
                    ? "No hay accionables pendientes en el rango."
                    : "Todavía no hay accionables abordados."}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <details className="coaching-snapshots">
        <summary>Última foto de los deals · {currentSnapshots.length} registros</summary>
        <p>
          Estado actual de HubSpot para estos filtros. No es un histórico de reuniones. El tipo y el
          contador son los valores registrados, pendientes de conciliación; la calidad mide la
          información disponible, no el desempeño del comercial.
        </p>
        <div className="table-wrap">
          <table className="pulse-table">
            <thead>
              <tr>
                <th>Deal</th>
                <th>Comercial</th>
                <th>Última reunión registrada</th>
                <th>Mejora y evidencia</th>
                <th>Calidad informativa</th>
                <th>Contador registrado</th>
              </tr>
            </thead>
            <tbody>
              {currentSnapshots.slice(0, 60).map((row) => (
                <tr key={row.dealId}>
                  <td>
                    <a
                      href={`https://app.hubspot.com/contacts/23480943/deal/${row.dealId}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {row.dealName} ↗
                    </a>
                  </td>
                  <td>{row.ownerName}</td>
                  <td>
                    {fmtDate(row.date)}
                    <small className="coaching-snapshot-meta">
                      {row.rawMeetingType} ·{" "}
                      {row.meetingId ? "ID de reunión registrado" : "Sin ID de reunión"}
                    </small>
                  </td>
                  <td className="cq-evidence">
                    <strong>{row.categoryLabel}</strong>
                    {row.evidence ? (
                      <ExpandableCellText text={row.evidence} label="Evidencia de mejora" />
                    ) : (
                      <p>Sin evidencia registrada</p>
                    )}
                  </td>
                  <td>{row.informationQuality ?? "Sin dato"}</td>
                  <td>
                    {row.recordedMeetingCount ?? "Sin dato"}
                    <small className="coaching-snapshot-meta">Sin conciliación por reunión</small>
                  </td>
                </tr>
              ))}
              {!currentSnapshots.length ? (
                <tr>
                  <td colSpan={6}>Sin coaching registrado en estos filtros.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        {currentSnapshots.length > 60 ? (
          <p>Se muestran los primeros 60 de {currentSnapshots.length} registros.</p>
        ) : null}
      </details>
      <SectionTitle note="Coaching, reuniones y estado actual son fuentes distintas">
        Fuentes y alcance
      </SectionTitle>
      <p className="coaching-source-note">
        Las gráficas usan eventos de coaching existentes en Memory, contrastados con el ID, la
        fecha, el deal y la participación del comercial en Diio. La clasificación A/B/C viene del
        análisis terminado y su playbook verificado. Cambiar la foto actual del deal no borra ni
        modifica ese histórico. Los documentos de coaching y el contador del deal no equivalen por
        sí solos a reuniones únicas. Publicar una edición verificada no activa la sincronización automática de las fuentes.
      </p>
      </>}
    </main>
  );
}
