import type { SitePlan, ThemePreset } from "@/lib/generated/prisma/enums";

/**
 * The single source of truth for what each plan includes (docs/architecture.md §9). Billing stays
 * in the LMS: plans change through /api/provision, the LMS webhook or the super-admin console, and
 * the dashboard links to the LMS for upgrades (lib/payments).
 *
 * When a feature is checked:
 *  - customDomain: connecting a domain (immediately; a verified domain keeps working after a
 *    downgrade until it is removed, so a teacher's site never goes dark mid-term);
 *  - themes: saving the theme, onboarding, and at publish (a Basic site on a Pro theme is published
 *    in the first Basic theme);
 *  - poweredByLink: the footer credit, at publish;
 *  - gatedResources: the "get it free" form on the public site (live: the action checks the plan);
 *  - analytics: the dashboard Analytics page (views are counted for every site).
 */
export type PlanFeatures = {
  label: string;
  customDomain: boolean;
  themes: readonly ThemePreset[];
  poweredByLink: boolean;
  gatedResources: boolean;
  analytics: boolean;
};

const ALL_THEMES: readonly ThemePreset[] = ["SCHOLAR", "CHALKBOARD", "BRIGHT_MINDS", "EXAM_PRO"];

export const PLANS: Record<SitePlan, PlanFeatures> = {
  BASIC: { label: "Basic", customDomain: false, themes: ["SCHOLAR", "BRIGHT_MINDS"], poweredByLink: true, gatedResources: false, analytics: false },
  PRO: { label: "Pro", customDomain: true, themes: ALL_THEMES, poweredByLink: false, gatedResources: true, analytics: true },
};

export const SITE_PLANS = ["BASIC", "PRO"] as const satisfies readonly SitePlan[];

export function themeAllowed(plan: SitePlan, preset: ThemePreset): boolean {
  return PLANS[plan].themes.includes(preset);
}

/** The preset a site is published in: its own, or the plan's first theme when the plan doesn't include it. */
export function publishablePreset(plan: SitePlan, preset: ThemePreset): ThemePreset {
  return themeAllowed(plan, preset) ? preset : PLANS[plan].themes[0];
}

/** The cheapest plan that includes a feature, for "Pro" badges and upgrade prompts. */
export function planFor(test: (p: PlanFeatures) => boolean): SitePlan | null {
  return SITE_PLANS.find((p) => test(PLANS[p])) ?? null;
}
