import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { DiioSource } from "./DiioSource";
import {
  axes,
  roles,
  withActor,
  flowLayout,
  scopeDiscovery,
  type Axis,
  type DiscoveryRow,
} from "@/lib/discovery-flow";
import "./DiscoveryFlow.css";

const palette: Record<string, string> = {
  "Muy alto": "#39d5a2",
  Alto: "#92d89b",
  Medio: "#ebbd65",
  Bajo: "#fa9464",
  "Muy bajo": "#fc7182",
  Mapeado: "#54c6bd",
  "Otros roles": "#bc99fb",
  Ganado: "#4fd4aa",
  Perdido: "#ef8490",
  Abierto: "#91b6ff",
};
const pct = (n: number, d: number) => (d ? Math.round((100 * n) / d) + "%" : "—");
type Selection = Partial<Record<Axis, string>>;

export function DiscoveryFlow({
  data,
  reps,
  periods,
  range,
}: {
  data: DiscoveryRow[];
  reps: { id: string; name: string }[];
  periods: string[];
  range: string;
}) {
  const [include, setInclude] = useState(false);
  const [selection, setSelection] = useState<Selection>({});
  const [page, setPage] = useState(0);
  const [show, setShow] = useState(false);
  const owners = reps.map((r) => r.id);
  const { all, rated } = scopeDiscovery(data, owners, periods);
  const [role, setRole] = useState("decisor_compra");
  const rows = (include ? all : rated).map((row) => withActor(row, role));
  const { columns, links, height } = flowLayout(rows, owners);
  const matches = (row: (typeof rows)[number]) =>
    axes.every((axis) => !selection[axis] || selection[axis] === row[axis]);
  const selected = rows.filter(matches);
  const wins = selected.filter((x) => x.outcome === "Ganado").length;
  const closed = wins + selected.filter((x) => x.outcome === "Perdido").length;
  const label = (axis: Axis, k: string) =>
    axis === "owner" ? (reps.find((r) => r.id === k)?.name ?? k) : k;
  const color = (a: Axis, k: string) => (a === "owner" ? "#95a8f8" : (palette[k] ?? "#9da3b2"));
  const pick = (next: Selection) => {
    setSelection(next);
    setPage(0);
  };
  const filter = (axis: Axis, key: string) => {
    const next = { ...selection };
    if (next[axis] === key) delete next[axis];
    else next[axis] = key;
    if (!rows.some((r) => axes.every((a) => !next[a] || next[a] === r[a]))) pick({ [axis]: key });
    else pick(next);
  };
  const active = axes.filter((a) => selection[a]);
  const maxPage = Math.max(0, Math.ceil(selected.length / 8) - 1);
  const current = Math.min(maxPage, page);
  return (
    <section className="discovery-flow" aria-label="Comprensión de la necesidad">
      <header>
        <div>
          <small>DESCUBRIMIENTO · {range}</small>
          <h2 className="pulse-h2">
            Comprensión de la necesidad{" "}
            <DiioSource
              field="Nivel de comprensión de la necesidad"
              value="El nivel describe cómo el comercial identificó y validó el problema, su impacto y el resultado esperado."
            />
          </h2>
          <p>
            Negocios creados en el período · Propietario y resultado actuales del pipeline Comercial
          </p>
        </div>
        <div className="df-coverage">
          <b>
            {rated.length} de {all.length} con nivel · {pct(rated.length, all.length)}
          </b>
          <label>
            <input
              type="checkbox"
              checked={include}
              onChange={(e) => {
                setInclude(e.target.checked);
                pick({});
              }}
            />{" "}
            Incluir sin calificación ({all.length - rated.length})
          </label>
        </div>
      </header>
      {rows.length ? (
        <>
          <label className="df-role">
            Actor a analizar
            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                pick({});
              }}
            >
              {Object.entries(roles).map(([id, name]) => (
                <option key={id} value={id}>
                  {name} · {rows.filter((r) => r.actors.includes(id)).length}
                </option>
              ))}
            </select>
          </label>
          <p className="df-note">
            Roles registrados en HubSpot. «Otros roles» indica que falta el rol elegido. «Sin
            registro» indica que el negocio no tiene etiquetas. El registro por sí solo no demuestra
            que el comercial haya validado el rol.
          </p>
          <div className="df-scroll">
            <div className="df-stage">
              <div className="df-captions">
                <span>Comercial</span>
                <span>Nivel de comprensión</span>
                <span>{roles[role]}</span>
                <span>Resultado</span>
              </div>
              <div style={{ position: "relative", height }}>
                <svg
                  viewBox={"0 0 1400 " + height}
                  width="100%"
                  height={height}
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  {links.map(({ i, from, to, y, end, h, count }) => {
                    const x = 200 + 400 * i,
                      z = x + 200;
                    const subset = selected.filter(
                      (r) => r[from.axis] === from.key && r[to.axis] === to.key,
                    ).length;
                    const ribbon = (depth: number) =>
                      "M" +
                      x +
                      " " +
                      y +
                      " C" +
                      (x + 95) +
                      " " +
                      y +
                      " " +
                      (z - 95) +
                      " " +
                      end +
                      " " +
                      z +
                      " " +
                      end +
                      " v" +
                      depth +
                      " C" +
                      (z - 95) +
                      " " +
                      (end + depth) +
                      " " +
                      (x + 95) +
                      " " +
                      (y + depth) +
                      " " +
                      x +
                      " " +
                      (y + depth) +
                      " Z";
                    const title = label(from.axis, from.key) + " → " + label(to.axis, to.key);
                    return (
                      <g
                        key={JSON.stringify([i, from.key, to.key])}
                        fill={color("level", i ? from.key : to.key)}
                        onClick={() => pick({ [from.axis]: from.key, [to.axis]: to.key })}
                      >
                        <title>
                          {title} · {count} negocios
                        </title>
                        <path d={ribbon(h)} opacity=".09" />
                        <path
                          d={ribbon((h * subset) / count)}
                          opacity={active.length ? ".75" : ".46"}
                        />
                      </g>
                    );
                  })}
                </svg>
                {columns.map((col, i) =>
                  col.map((n) => {
                    const chosen = selection[n.axis] === n.key;
                    const total = selected.filter((r) => r[n.axis] === n.key).length;
                    return (
                      <button
                        type="button"
                        key={n.axis + n.key}
                        className="df-node"
                        aria-pressed={chosen}
                        style={{
                          left: (i * 200) / 7 + "%",
                          top: n.y,
                          height: Math.max(38, n.h),
                          borderColor: color(n.axis, n.key),
                          opacity: total ? 1 : 0.53,
                        }}
                        onClick={() => filter(n.axis, n.key)}
                      >
                        <span>{label(n.axis, n.key)}</span>
                        <b>
                          {active.length && total !== n.count ? total + "/" : ""}
                          {n.count}
                        </b>
                      </button>
                    );
                  }),
                )}
              </div>
            </div>
          </div>
          <footer>
            <div aria-live="polite">
              <strong>{selected.length} negocios</strong> · {wins} de {closed} cerrados ganados ·
              Cierre {pct(wins, closed)}
            </div>
            {active.length > 0 ? (
              <button onClick={() => pick({})}>Limpiar selección</button>
            ) : (
              <span>Selecciona un nodo o una conexión</span>
            )}
            <button className="df-action" aria-expanded={show} onClick={() => setShow(!show)}>
              {show ? "Ocultar negocios" : "Ver negocios"}
            </button>
          </footer>
          <div className="df-expand" data-open={show}>
            <div inert={!show}>
              {selected.slice(current * 8, current * 8 + 8).map((r) => (
                <a key={r.id} href={r.url} target="_blank" rel="noreferrer">
                  <b>{r.name}</b>
                  <span>{label("owner", r.owner)}</span>
                  <span>{r.level}</span>
                  <span className="df-tags">
                    {r.actors.map((id) => roles[id] ?? id).join(" · ") || "Sin registro"}
                  </span>
                  <span>{r.outcome}</span>
                  <ArrowUpRight size={14} />
                </a>
              ))}
              {maxPage > 0 && (
                <footer>
                  <button disabled={!current} onClick={() => setPage(current - 1)}>
                    Anterior
                  </button>
                  {current + 1} / {maxPage + 1}
                  <button disabled={current === maxPage} onClick={() => setPage(current + 1)}>
                    Siguiente
                  </button>
                </footer>
              )}
            </div>
          </div>
        </>
      ) : (
        <p className="df-empty">
          {all.length
            ? "Sin niveles para este filtro. Activa «Incluir sin calificación» para revisar los negocios."
            : "No hay negocios creados en este período para el equipo seleccionado."}
        </p>
      )}
      <p className="df-note">
        Cada negocio cuenta una vez. El propietario actual puede diferir de quien llevó la reunión.
        La tasa de cierre excluye abiertos y otras etapas.
      </p>
    </section>
  );
}
