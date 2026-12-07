import type { SitePlan } from "@/lib/generated/prisma/enums";
import { env } from "@/lib/env";

/**
 * Payments (D4): billing stays in the LMS. This interface is the seam for taking payments here
 * later (e.g. PayHere or Stripe); today the only provider sends teachers to the LMS to upgrade, and
 * the LMS tells us about plan changes through /api/provision or the LMS webhook.
 */
export interface PaymentProvider {
  readonly id: string;
  /** Where the teacher upgrades or changes plan; null when there is nowhere to send them. */
  upgradeUrl(
    site: { externalId: string | null; plan: SitePlan },
    target: SitePlan,
  ): string | null;
}

/** "Upgrade in the LMS": the LMS's billing page, when LMS_BASE_URL is set. */
export function lmsBilling(base: string | undefined): PaymentProvider {
  return {
    id: "lms",
    upgradeUrl(site, target) {
      if (!base || site.plan === target) return null;
      const url = new URL("/billing/upgrade", base);
      url.searchParams.set("plan", target.toLowerCase());
      if (site.externalId) url.searchParams.set("teacher", site.externalId);
      return url.toString();
    },
  };
}

export function payments(): PaymentProvider {
  return lmsBilling(env().LMS_BASE_URL);
}
