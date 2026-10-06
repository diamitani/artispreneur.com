/**
 * Visual QA for the EPK template (EPK Agent §6): renders the fixture artists
 * in Chromium at desktop + phone width, prints the Letter PDF, and fails if
 * the page scrolls sideways or the full kit spills past 3 PDF pages.
 *
 *   npx tsx tests/epk/render-check.ts [outDir]
 *
 * Requires Playwright (preinstalled in Claude Code cloud sessions, or
 * `npm i -D playwright`). Image hosts in the fixtures are stubbed locally.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import type { EpkTemplateType } from "../../lib/epk/epk-builder-engine";
import { executeEpkKitPipeline } from "../../lib/epk/epk-kit";
import { FULL_ARTIST, SPARSE_ARTIST } from "./fixtures";

const require = createRequire(import.meta.url);
function loadPlaywright() {
  for (const id of ["playwright", "/opt/node22/lib/node_modules/playwright"]) {
    try { return require(id); } catch { /* try next */ }
  }
  throw new Error("Playwright not found. Install it with `npm i -D playwright`.");
}

const SVG = (label: string, hue: number) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},40%,55%)"/><stop offset="1" stop-color="hsl(${hue + 40},30%,20%)"/></linearGradient></defs><rect width="1200" height="1200" fill="url(#g)"/><text x="600" y="640" font-family="Arial" font-size="90" fill="#fff" text-anchor="middle">${label}</text></svg>`;

async function main() {
  const out = process.argv[2] || "tests/epk/.render";
  mkdirSync(out, { recursive: true });
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const failures: string[] = [];
  const cases: [string, typeof FULL_ARTIST, EpkTemplateType][] = [
    ["full-kit", FULL_ARTIST, "kit"],
    ["full-general", FULL_ARTIST, "general"],
    ["full-booking", FULL_ARTIST, "booking"],
    ["full-one_sheeter", FULL_ARTIST, "one_sheeter"],
    ["sparse-general", SPARSE_ARTIST, "general"],
  ];
  try {
    for (const [name, artist, template] of cases) {
      const epk = await executeEpkKitPipeline(artist, template);
      writeFileSync(join(out, `${name}.html`), epk.htmlOutput);
      for (const [label, width, height] of [["desktop", 1280, 900], ["mobile", 390, 844]] as const) {
        const page = await browser.newPage({ viewport: { width, height } });
        await page.route("https://images.example.com/**", (route: { request(): { url(): string }; fulfill(o: object): void }) =>
          route.fulfill({ contentType: "image/svg+xml", body: SVG(route.request().url().split("/").pop()!.replace(".jpg", ""), width % 360) }));
        await page.route(/^https:\/\/(?!images\.example\.com)/, (route: { abort(): void }) => route.abort());
        await page.setContent(epk.htmlOutput, { waitUntil: "load" });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (overflow > 1) failures.push(`${name} ${label}: horizontal scroll of ${overflow}px`);
        await page.screenshot({ path: join(out, `${name}-${label}.png`), fullPage: label === "desktop" });
        if (label === "desktop") {
          const pdf: Buffer = await page.pdf({ format: "Letter", printBackground: true, preferCSSPageSize: true });
          writeFileSync(join(out, `${name}.pdf`), pdf);
          const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
          console.log(`${name}: ${pages} PDF page(s), QA ${epk.qa?.passed ? "passed" : "FAILED"}, ${epk.qa?.warnings.length} warning(s)`);
          if (pages > 3) failures.push(`${name}: PDF is ${pages} pages (target ≤ 3)`);
        }
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  if (failures.length) {
    console.error(failures.join("\n"));
    process.exit(1);
  }
  console.log(`Render check passed. Files in ${out}`);
}

main().catch((error) => { console.error(error); process.exit(1); });
