import type { SitePlan } from "@/lib/generated/prisma/enums";

/**
 * One place for what each plan includes. Phase 7 extends it (themes allowed, custom domain,
 * resource gating, analytics) and the dashboard reads it for upgrade prompts.
 */
export const PLANS: Record<SitePlan, { poweredByLink: boolean }> = {
  BASIC: { poweredByLink: true },
  PRO: { poweredByLink: false },
};
