import { expect, test } from "bun:test";
import { commissionOwnerOptions, commissionOwnerSelection, defaultPulseOwner, defaultPulsePeriod } from "../src/lib/pulse-filter-defaults";

const owners = {
  "82596016": "ae@example.com",
  "91603512": "kam@example.com",
  "331766554": "gonza@example.com",
  "123": "other@example.com",
};

test("defaults an authenticated AE or KAM to their own owner, with Gonza on Equipo", () => {
  expect(defaultPulseOwner(" AE@EXAMPLE.COM ", owners, "all")).toBe("82596016");
  expect(defaultPulseOwner("kam@example.com", owners, "all")).toBe("91603512");
  expect(defaultPulseOwner("gonza@example.com", owners, "all")).toBe("team");
  expect(defaultPulseOwner("other@example.com", owners, "all")).toBe("team");
  expect(defaultPulseOwner("kam@example.com", owners, "AE")).toBe("team");
});

test("uses Equipo when account identity is missing or ambiguous", () => {
  expect(defaultPulseOwner(null, owners, "all")).toBe("team");
  expect(defaultPulseOwner("ae@example.com", undefined, "all")).toBe("team");
  expect(defaultPulseOwner("ae@example.com", { ...owners, "123": "ae@example.com" }, "all")).toBe("team");
});

test("Comisiones defaults Gonza to his own owner while the general report remains team", () => {
  expect(defaultPulseOwner("gonza@example.com", owners, "all", true)).toBe("331766554");
  expect(defaultPulseOwner("gonza@example.com", owners, "KAM", true)).toBe("team");
  expect(defaultPulseOwner("gonza@example.com", owners, "all")).toBe("team");
});

test("starts in the current calendar quarter in America/Coyhaique", () => {
  expect(defaultPulsePeriod(Date.parse("2026-11-25T12:00:00Z"))).toEqual({ year: "2026", quarter: "4" });
  expect(defaultPulsePeriod(Date.parse("2027-01-01T02:59:59Z"))).toEqual({ year: "2026", quarter: "4" });
  expect(defaultPulsePeriod(Date.parse("2027-01-01T03:00:00Z"))).toEqual({ year: "2027", quarter: "1" });
});


test("Comisiones shows only known AE/KAM owners, including commercial historical owners", () => {
  const options = commissionOwnerOptions({ "82596016": "Andrés", "91603512": "Naty", "123": "Camilo", "team": "Equipo" }, [
    ["82596016", "Nombre anterior"], ["93662868", "Felipe"], ["999", "Claudia"], ["", "Sin asignar"],
  ]);
  expect(options).toEqual([["82596016", "Andrés"], ["93662868", "Felipe"], ["91603512", "Naty"]]);
  expect(commissionOwnerSelection("123", "91603512", options)).toBe("91603512");
  expect(commissionOwnerSelection("team", "91603512", options)).toBe("team");
  expect(commissionOwnerSelection("93662868", "91603512", options)).toBe("93662868");
  expect(commissionOwnerSelection(null, "331766554", options)).toBe("team");
});
