import { currentMonthKey } from "./deal-month-summary";
import { roleOfOwner, type RoleFilter } from "./owner-roles";

const GONZA_OWNER_ID = "331766554";

export function defaultPulsePeriod(now: number) {
  const [year, month] = currentMonthKey(now).split("-");
  return { year: year!, quarter: String(Math.ceil(Number(month) / 3)) };
}

/** Match the authenticated account to its native HubSpot owner, never by display name. */
export function defaultPulseOwner(
  accountEmail: string | null,
  ownerEmails: Record<string, string> | undefined,
  role: RoleFilter,
  includeManager = false,
) {
  const email = accountEmail?.trim().toLowerCase();
  if (!email || !ownerEmails) return "team";

  const matches = Object.entries(ownerEmails).filter(([, ownerEmail]) => ownerEmail.trim().toLowerCase() === email);
  if (matches.length !== 1) return "team";

  const ownerId = matches[0]![0];
  const ownerRole = roleOfOwner(ownerId);
  return (includeManager || ownerId !== GONZA_OWNER_ID) && ownerRole && (role === "all" || ownerRole === role)
    ? ownerId
    : "team";
}

/** Use the existing commercial-role roster, including valid historical owners missing from this period. */
export function commissionOwnerOptions(current: Record<string, string>, history: readonly (readonly [string, string])[]): [string, string][] {
  return [...new Map([...history, ...Object.entries(current)]).entries()]
    .filter(([id]) => roleOfOwner(id) !== null)
    .sort((a, b) => a[1].localeCompare(b[1], "es"));
}

/** Reject an unavailable or noncommercial owner carried over from another report. */
export function commissionOwnerSelection(requested: string | null, fallback: string, options: readonly (readonly [string, string])[]): string {
  const allowed = (id: string) => id === "team" || (roleOfOwner(id) !== null && options.some(([candidate]) => candidate === id));
  if (requested !== null && allowed(requested)) return requested;
  return allowed(fallback) ? fallback : "team";
}
