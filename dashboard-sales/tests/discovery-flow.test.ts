import { test, expect } from "bun:test";
import {
  currentOutcome,
  parseActors,
  withActor,
  discoveryLevel,
  flowLayout,
  scopeDiscovery,
  levelOrder,
} from "../src/lib/discovery-flow";
const rows = levelOrder.map((level, i) => ({
  id: String(i),
  name: "Demo",
  owner: i % 2 ? "a" : "b",
  period: "2026-Q4",
  actors: parseActors(i % 2 ? "sponsor;decisor_compra" : "sponsor"),
  url: "#",
  level,
  outcome: i % 3 ? "Abierto" : "Ganado",
}));
test("La cobertura excluye blancos, no evaluables y valores desconocidos", () => {
  expect(discoveryLevel("  ")).toBe("Sin dato");
  expect(discoveryLevel("alto")).toBe("Alto");
  expect(discoveryLevel("No evaluable")).toBe("No evaluable");
  expect(discoveryLevel("5")).toBe("Sin clasificar");
  const scope = scopeDiscovery([...rows, ...rows], ["a", "b"], ["2026-Q4"]);
  expect(scope.rated).toHaveLength(5);
  expect(scope.all).toHaveLength(8);
  expect(scopeDiscovery(rows, ["a"], ["2026-Q4"]).all).toHaveLength(4);
  expect(scopeDiscovery(rows, ["a"], ["2026-Q3"]).all).toHaveLength(0);
});
test("Los flujos conservan el número de negocios en las tres transiciones", () => {
  const flow = flowLayout(
    rows.map((row) => withActor(row, "decisor_compra")),
    ["a", "b"],
  );
  for (const i of [0, 1, 2])
    expect(flow.links.filter((l) => l.i === i).reduce((s, l) => s + l.count, 0)).toBe(rows.length);
  for (const col of flow.columns) expect(col.reduce((s, n) => s + n.count, 0)).toBe(rows.length);
  expect(flowLayout([], []).links).toHaveLength(0);
});
test("Usa etapas comerciales de HubSpot y separa etapas desconocidas", () => {
  expect(currentOutcome("173990327", false)).toBe("Ganado");
  expect(currentOutcome("171385869", false)).toBe("Perdido");
  expect(currentOutcome("x", true)).toBe("Abierto");
  expect(currentOutcome("x", false)).toBe("Otra etapa");
});
test("Separa roles múltiples, otros roles y ausencia de evidencia", () => {
  expect(parseActors("sponsor; sponsor;")).toEqual(["sponsor"]);
  expect(withActor(rows[1]!, "decisor_compra").actor).toBe("Mapeado");
  expect(withActor(rows[1]!, "legal").actor).toBe("Otros roles");
  expect(withActor({ ...rows[1]!, actors: parseActors(null) }, "legal").actor).toBe("Sin registro");
});
