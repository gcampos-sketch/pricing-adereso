import { createServerFn } from "@tanstack/react-start";
import { requireMfa } from "./require-mfa";
import type { OnboardingMode } from "./onboarding-deals";

export const getOnboardingDeals = createServerFn({ method: "POST" })
  .middleware([requireMfa])
  .inputValidator((input: { ids: string[]; mode: OnboardingMode }) => {
    if (!Array.isArray(input?.ids) || !input.ids.length || input.ids.length > 50
      || input.ids.some(id => typeof id !== "string" || !/^\d+$/.test(id))
      || (input.mode !== "kickoff" && input.mode !== "warning" && input.mode !== "rollout")) {
      throw Error("Selección de negocios inválida");
    }
    return { ids: [...new Set(input.ids)], mode: input.mode };
  })
  .handler(async ({ data }) => {
    const { readOnboardingDeals } = await import("./onboarding-deals.server");
    return readOnboardingDeals(data.ids, data.mode);
  });
