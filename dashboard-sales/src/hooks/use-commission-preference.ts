import { useSyncExternalStore } from "react";
import { useAccountEmail } from "@/components/AuthGate";
import { commissionNumber, commissionTargetKey, validCommissionTarget } from "@/lib/won-commission";

const eventName = "commission-target-changed";

function subscribe(notify: () => void) {
  window.addEventListener(eventName, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(eventName, notify);
    window.removeEventListener("storage", notify);
  };
}

const empty = () => "";

export function useCommissionTarget(scope: string) {
  const account = useAccountEmail();
  const key = commissionTargetKey(account, scope);
  const value = useSyncExternalStore(subscribe, () => {
    try { return key ? localStorage.getItem(key) ?? "" : ""; }
    catch { return ""; }
  }, empty);
  function save(next: string) {
    if (!key) throw new Error("Cuenta no disponible");
    if (next.trim() && !validCommissionTarget(next)) throw new Error("Comisión base inválida");
    if (next) localStorage.setItem(key, next);
    else localStorage.removeItem(key);
    window.dispatchEvent(new Event(eventName));
  }
  return [value, save] as const;
}

/** Read each owner's own rate for team totals; never apply one team's rate to all sellers. */
export function useCommissionTargets(scopes: string[]) {
  const account = useAccountEmail();
  const snapshot = useSyncExternalStore(subscribe, () => {
    try { return account ? JSON.stringify(scopes.map(scope => localStorage.getItem(commissionTargetKey(account, scope)!))) : ""; }
    catch { return ""; }
  }, empty);
  const values: (string | null)[] = snapshot ? JSON.parse(snapshot) : [];
  return Object.fromEntries(scopes.map((scope, index) => [scope, commissionNumber(values[index])]));
}

export function useVerifiedCommissionArr(dealIds: string[]) {
  const account = useAccountEmail();
  const key = (id: string) => `commission-arr/v1:${account}:${id}`;
  const snapshot = useSyncExternalStore(subscribe, () => {
    try { return account ? JSON.stringify(dealIds.map(id => localStorage.getItem(key(id)))) : ""; }
    catch { return ""; }
  }, empty);
  const saved: (string | null)[] = snapshot ? JSON.parse(snapshot) : [];
  const amounts = new Map(dealIds.map((id, index) => [id, commissionNumber(saved[index])]));
  function save(id: string, value: number | null) {
    if (!account) throw new Error("Cuenta no disponible");
    if (value === null) localStorage.removeItem(key(id));
    else localStorage.setItem(key(id), String(value));
    window.dispatchEvent(new Event(eventName));
  }
  return { amounts, save };
}
