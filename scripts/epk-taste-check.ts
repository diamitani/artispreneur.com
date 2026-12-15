/**
 * Taste check for every EPK template frame (npm run epk:taste).
 *
 * Renders each frame x press-kit case in Chromium, runs the taste audit at
 * 1440, 768 and 390 (off-centre margins, text at the edge, blank stretches,
 * missing photos, contrast, sideways scroll, tap targets), prints the Letter
 * PDF and counts its pages, and saves screenshots for a human to look at.
 *
 *   npx tsx scripts/epk-taste-check.ts [outDir] [--photos <dir with .jpg files>] [--only <frame>]
 *
 * Fixtures are fictional (tests/epk/fixtures.ts). Image hosts are stubbed:
 * --photos maps them to local files you are allowed to use, otherwise
 * generated placeholder art is served. Exit code 1 on any FAIL finding.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import type { EpkSubmissionInputs, EpkTemplateType } from "../lib/epk/epk-builder-engine";
import { executeEpkKitPipeline } from "../lib/epk/epk-kit";
import { DESIGN_FAMILIES, type EpkDesignFamily } from "../lib/epk/creative/direction";
import { runTasteAudit, type TasteFinding } from "../lib/epk/creative/taste-audit";
import { lintCopy } from "../lib/epk/creative/copy-tells";
import { FULL_ARTIST, SPARSE_ARTIST } from "../tests/epk/fixtures";

const require = createRequire(import.meta.url);
function loadPlaywright() {
  for (const id of ["playwright", "/opt/node22/lib/node_modules/playwright"]) {
    try { return require(id); } catch { /* try next */ }
  }
  throw new Error("Playwright not found. Install it with `npm i -D playwright`.");
}

const PHOTO_NAMES = ["nova-hero.jpg", "nova-bio.jpg", "nova-live.jpg", "nova-studio.jpg", "gowest.jpg"];
const GALLERY_ARTIST: EpkSubmissionInputs = {
  ...FULL_ARTIST,
  photoUrls: ["https://images.example.com/nova-live.jpg", "https://images.example.com/nova-studio.jpg"],
};
const SVG = (label: string, hue: number) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},38%,58%)"/><stop offset="1" stop-color="hsl(${hue + 40},30%,18%)"/></linearGradient></defs><rect width="1200" height="1500" fill="url(#g)"/><circle cx="600" cy="560" r="210" fill="rgba(0,0,0,.28)"/><rect x="330" y="820" width="540" height="700" rx="260" fill="rgba(0,0,0,.28)"/><text x="600" y="1420" font-family="Arial" font-size="56" fill="#fff" text-anchor="middle">${label}</text></svg>`;

function args() {
  const a = process.argv.slice(2);
  const flag = (n: string) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : undefined; };
  return { out: a.find((x, i) => !x.startsWith("--") && !a[i - 1]?.startsWith("--")) || "tests/epk/.taste", photos: flag("--photos"), only: flag("--only") as EpkDesignFamily | undefined };
}

async function main() {
  const { out, photos, only } = args();
  mkdirSync(out, { recursive: true });
  const local = photos ? readdirSync(photos).filter((f) => /\.jpe?g$/i.test(f)).map((f) => readFileSync(join(photos, f))) : [];
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const cases: [string, EpkSubmissionInputs, EpkTemplateType][] = [
    ["full-kit", GALLERY_ARTIST, "kit"],
    ["full-booking", GALLERY_ARTIST, "booking"],
    ["sparse-general", SPARSE_ARTIST, "general"],
  ];
  const rows: string[] = ["| Frame | Case | Density | PDF pages | Result | Findings |", "|---|---|---|---|---|---|"];
  const failures: TasteFinding[] = [];
  try {
    for (const family of DESIGN_FAMILIES.filter((f) => !only || f === only)) {
      for (const [name, artist, template] of cases) {
        const epk = await executeEpkKitPipeline({ ...artist, creativeBrief: { family } }, template);
        const supplied = new Set([artist.heroImageUrl, artist.bioImageUrl, ...(artist.photoUrls || [])].filter(Boolean)).size;
        const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
        await page.route("https://images.example.com/**", (route: { request(): { url(): string }; fulfill(o: object): void }) => {
          const file = route.request().url().split("/").pop()!;
          const idx = Math.max(0, PHOTO_NAMES.indexOf(file));
          if (local.length) return route.fulfill({ contentType: "image/jpeg", body: local[idx % local.length] });
          return route.fulfill({ contentType: "image/svg+xml", body: SVG(file.replace(".jpg", ""), (idx * 67) % 360) });
        });
        await page.route(/^https:\/\/(?!images\.example\.com)/, (route: { abort(): void }) => route.abort());
        await page.setContent(epk.htmlOutput, { waitUntil: "load" });
        const report = await runTasteAudit(page, { photosSupplied: template === "kit" || template === "general" ? supplied : 0 });
        const id = `${family}-${name}`;
        writeFileSync(join(out, `${id}.html`), epk.htmlOutput);
        for (const width of [1440, 390]) {
          await page.setViewportSize({ width, height: width > 500 ? 900 : 844 });
          await page.screenshot({ path: join(out, `${id}-${width}.png`), fullPage: true });
        }
        await page.emulateMedia({ media: "print" });
        const pdf: Buffer = await page.pdf({ format: "Letter", printBackground: true, preferCSSPageSize: true });
        writeFileSync(join(out, `${id}.pdf`), pdf);
        const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
        await page.close();
        // Copy pass on the generated prose (bios, tagline, headline), not on list separators.
        for (const tell of lintCopy(Object.values(epk.bios || {}).filter((v) => typeof v === "string").join("\n")))
          report.findings.push({ id: `copy-${tell.id}` as TasteFinding["id"], level: tell.level, width: 0, detail: `Copy: "${tell.match}"` });
        if (report.findings.some((f) => f.level === "fail")) report.status = "failed";
        const fails = report.findings.filter((f) => f.level === "fail");
        failures.push(...fails);
        rows.push(`| ${family} | ${name} | ${epk.creativeDirection?.density} | ${pages} | ${report.status} | ${report.findings.map((f) => `${f.level.toUpperCase()} ${f.id} @${f.width}: ${f.detail}`).join("<br>") || "none"} |`);
        console.log(`${id}: ${report.status}, ${pages} PDF page(s)${report.findings.length ? "\n  " + report.findings.map((f) => `${f.level} ${f.id} @${f.width}: ${f.detail}`).join("\n  ") : ""}`);
      }
    }
  } finally {
    await browser.close();
  }
  writeFileSync(join(out, "taste-report.md"), `# EPK taste check\n\n${rows.join("\n")}\n`);
  if (failures.length) { console.error(`${failures.length} FAIL finding(s). See ${join(out, "taste-report.md")}`); process.exit(1); }
  console.log(`Taste check passed. Screenshots and report in ${out}`);
}

main().catch((error) => { console.error(error); process.exit(1); });
