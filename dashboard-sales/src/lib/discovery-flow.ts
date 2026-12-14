import { WON_STAGES, LOST_STAGES } from "./commercial-outcomes";

export const levelField = "nivel_de_comprension_de_la_necesidad__diio";
export const ratings = ["Muy alto", "Alto", "Medio", "Bajo", "Muy bajo"];
export const outcomes = ["Ganado", "Abierto", "Perdido", "Otra etapa"];
export const levelOrder = [...ratings, "No evaluable", "Sin dato", "Sin clasificar"];
export const roles: Record<string, string> = {
  decisor_compra: "Decisor de compra",
  sponsor: "Sponsor",
  lider_proyecto: "Líder de proyecto",
  tecnico_ti: "Técnico TI",
  finanzas: "Finanzas",
  legal: "Legal",
  usuario_operativo: "Usuario operativo",
};
export function parseActors(raw?: string | null) {
  return [
    ...new Set(
      (raw || "")
        .split(";")
        .map((v) => v.trim())
        .filter(Boolean),
    ),
  ];
}
export function withActor(row: DiscoveryRow, role: string) {
  return {
    ...row,
    actor: row.actors.includes(role)
      ? "Mapeado"
      : row.actors.length
        ? "Otros roles"
        : "Sin registro",
  };
}
export type DiscoveryRow = {
  id: string;
  name: string;
  url: string;
  owner: string;
  period: string;
  level: string;
  actors: string[];
  outcome: string;
};
export function discoveryLevel(raw?: string | null) {
  const clean = raw?.trim();
  if (!clean) return "Sin dato";
  return (
    [...ratings, "No evaluable"].find((s) => s.toLowerCase() === clean.toLowerCase()) ??
    "Sin clasificar"
  );
}
export function currentOutcome(stage: string, managed: boolean) {
  if (WON_STAGES.has(stage)) return "Ganado";
  if (LOST_STAGES.has(stage)) return "Perdido";
  return managed ? "Abierto" : "Otra etapa";
}
export function scopeDiscovery(rows: DiscoveryRow[], owners: string[], periods: string[]) {
  const unique = new Map<string, DiscoveryRow>();
  for (const row of rows)
    if (owners.includes(row.owner) && periods.includes(row.period)) unique.set(row.id, row);
  const all = [...unique.values()];
  return { all, rated: all.filter((row) => ratings.includes(row.level)) };
}
export type Axis = "owner" | "level" | "actor" | "outcome";
export const axes: Axis[] = ["owner", "level", "actor", "outcome"];
export function flowLayout(rows: ReturnType<typeof withActor>[], owners: string[]) {
  const orders = [owners, levelOrder, ["Mapeado", "Otros roles", "Sin registro"], outcomes];
  const columns = axes.map((axis, i) =>
    orders[i]!.map((key) => ({
      key,
      axis,
      count: rows.filter((row) => row[axis] === key).length,
      y: 0,
      h: 0,
    })).filter((n) => n.count),
  );
  const height = Math.max(290, ...columns.map((c) => c.length * 53 + 90));
  const scale =
    (height - Math.max(...columns.map((c) => c.length)) * 46) / Math.max(1, rows.length);
  for (const col of columns) {
    const gap = (height - scale * rows.length) / Math.max(1, col.length);
    let top = gap / 2;
    for (const node of col) {
      node.h = node.count * scale;
      node.y = top + node.h / 2;
      top += node.h + gap;
    }
  }
  const links = [];
  for (const i of [0, 1, 2]) {
    const next = columns[i + 1]!;
    const ends = next.map((n) => n.y - n.h / 2);
    for (const from of columns[i]!) {
      let y = from.y - from.h / 2;
      for (const [j, to] of next.entries()) {
        const count = rows.filter((r) => r[from.axis] === from.key && r[to.axis] === to.key).length;
        if (!count) continue;
        const h = count * scale;
        links.push({ i, from, to, count, h, y, end: ends[j]! });
        ends[j] = ends[j]! + h;
        y += h;
      }
    }
  }
  return { columns, links, height };
}
