import type { SectionKey } from "@/lib/generated/prisma/enums";

/** The one-page section order a new site starts with. HERO is always first; CONTACT always last. */
export const DEFAULT_SECTION_ORDER: SectionKey[] = [
  "HERO",
  "RESULTS_COUNTERS",
  "ABOUT",
  "CLASSES",
  "RESULTS",
  "TESTIMONIALS",
  "RESOURCES",
  "POSTS",
  "VIDEOS",
  "GALLERY",
  "LOCATIONS",
  "FAQ",
  "CONTACT",
];
