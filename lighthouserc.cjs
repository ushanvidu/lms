/**
 * Lighthouse CI budgets for public teacher sites (phase 5). Runs against `next start` with the
 * seeded demo sites (see .github/workflows/ci.yml, or locally: npm run build, npm start,
 * then npm run lhci).
 *
 * Device: Lighthouse's default mobile profile, a mid-range phone (4x CPU slowdown) on a
 * throttled 4G connection. Chrome resolves *.localhost to 127.0.0.1 by itself.
 *
 * Budgets from the brief: LCP < 2.5 s, CLS < 0.1, INP < 200 ms, Lighthouse SEO, Accessibility and
 * Best Practices >= 95. A page load can't measure INP (it needs real interactions), so Total
 * Blocking Time, its lab proxy, is held to 200 ms. JavaScript is checked by transfer size here
 * and split into "own" and "framework" by scripts/js-budget.mjs (decision D25).
 *
 * The demo sites are noindex by design (D33: fictional people), so the "is-crawlable" audit is
 * skipped; unit tests cover the robots rules for real sites.
 */
const port = process.env.LHCI_PORT ?? "3000";
const site = (slug, path = "/") => `http://${slug}.localhost:${port}${path}`;

module.exports = {
  ci: {
    collect: {
      url: [
        site("kavindu-maths"),
        site("kavindu-maths", "/classes/2027-al-theory-nugegoda"),
        site("kavindu-maths", "/posts/2027-al-theory-batch-starts"),
        site("dilani-scholarship"),
      ],
      numberOfRuns: Number(process.env.LHCI_RUNS ?? 3),
      settings: {
        skipAudits: ["is-crawlable"],
        chromeFlags: process.env.CI ? "--no-sandbox --headless=new" : "--headless=new",
      },
    },
    assert: {
      aggregationMethod: "median-run",
      assertions: {
        "categories:seo": ["error", { minScore: 0.95 }],
        "categories:accessibility": ["error", { minScore: 0.95 }],
        "categories:best-practices": ["error", { minScore: 0.95 }],
        "categories:performance": ["warn", { minScore: 0.9 }],
        "largest-contentful-paint": ["error", { maxNumericValue: 2500 }],
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.1 }],
        "total-blocking-time": ["error", { maxNumericValue: 200 }],
        "resource-summary:script:size": ["error", { maxNumericValue: 160 * 1024 }],
      },
    },
    upload: { target: "filesystem", outputDir: ".lighthouseci/reports" },
  },
};
