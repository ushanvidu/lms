/**
 * Class levels a teacher can pick (SiteSettings.levels). Labels are the `level.*` copy keys in
 * lib/i18n/copy.ts, so they read correctly in every language and can be rewritten per site.
 */
export const CLASS_LEVELS = ["GRADE_1_5", "GRADE_4", "GRADE_5", "GRADE_6_9", "OL", "AL", "LONDON_OL", "LONDON_AL", "UNIVERSITY"] as const;
export type ClassLevel = (typeof CLASS_LEVELS)[number];
