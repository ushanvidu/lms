#!/usr/bin/env node
/**
 * Public-page JavaScript budget (phase 5, decision D25), against a running `next start`.
 *
 * For each page, sums the gzip size of the module scripts a modern browser downloads (legacy
 * `noModule` polyfills are skipped: phones never fetch them), and splits it into
 *   - framework: chunks the marketing page loads too (React + the Next.js runtime), and
 *   - own:       everything else (our islands and site code),
 * then fails if either is over budget.
 *
 *   node scripts/js-budget.mjs [baseUrl]      (default http://127.0.0.1:3000)
 *
 * Hosts are sent as Host headers, so *.localhost needs no DNS.
 */
import { request } from "node:http";
import { gzipSync } from "node:zlib";

const BASE = new URL(process.argv[2] ?? "http://127.0.0.1:3000");
const PORT = BASE.port || "3000";
const KB = 1024;
const BUDGET = { own: 30 * KB, total: 160 * KB };
const BASELINE = { host: `localhost:${PORT}`, path: "/" };
const PAGES = [
  { host: `kavindu-maths.localhost:${PORT}`, path: "/" },
  { host: `kavindu-maths.localhost:${PORT}`, path: "/classes/2027-al-theory-nugegoda" },
  { host: `kavindu-maths.localhost:${PORT}`, path: "/posts/2027-al-theory-batch-starts" },
  { host: `dilani-scholarship.localhost:${PORT}`, path: "/" },
];

function get(host, path) {
  return new Promise((resolve, reject) => {
    const req = request({ hostname: BASE.hostname, port: PORT, path, headers: { host } }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => (res.statusCode === 200 ? resolve(Buffer.concat(chunks)) : reject(new Error(`${host}${path}: HTTP ${res.statusCode}`))));
    });
    req.on("error", reject);
    req.end();
  });
}

async function scripts(page) {
  const html = (await get(page.host, page.path)).toString("utf8");
  return [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g)].filter((m) => !/\bnoModule\b/i.test(m[0])).map((m) => m[1]);
}

const sizes = new Map();
async function gzipped(host, src) {
  if (!sizes.has(src)) sizes.set(src, gzipSync(await get(host, src), { level: 9 }).length);
  return sizes.get(src);
}

const baseline = new Set(await scripts(BASELINE));
let failed = false;
const fmt = (n) => `${(n / KB).toFixed(1)} KB`;
console.log(`JS budget (gzip -9): own <= ${fmt(BUDGET.own)}, total <= ${fmt(BUDGET.total)}\n`);
for (const page of PAGES) {
  let own = 0;
  let total = 0;
  for (const src of await scripts(page)) {
    const size = await gzipped(page.host, src);
    total += size;
    if (!baseline.has(src)) own += size;
  }
  const over = own > BUDGET.own || total > BUDGET.total;
  failed ||= over;
  console.log(`${over ? "FAIL" : "ok  "}  ${page.host}${page.path}\n      own ${fmt(own)} · framework ${fmt(total - own)} · total ${fmt(total)}`);
}
process.exit(failed ? 1 : 0);
