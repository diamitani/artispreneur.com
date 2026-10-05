/**
 * Build the full EPK Agent deliverable set for one artist, then enforce the contract.
 *
 *   npx tsx scripts/build-epk-kit.ts <intake.json> [outDir]
 *   npx tsx scripts/build-epk-kit.ts --fixture [outDir]     # fictional demo artist
 *
 * Writes, under outDir (default ./epk-out/<slug>):
 *   {slug}_epk.html · {slug}_epk_{general|booking|media|brand}.pdf
 *   {slug}_brief.md · {slug}_discography.csv · {slug}_data.json
 *
 * PDFs are Letter, rendered from the HTML with Chromium (Playwright, preinstalled
 * in Claude Code cloud sessions or `npm i -D playwright`). If any contract file is
 * missing or empty the script exits 1 and names it. Nothing is delivered partial.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { normalizeEpkInputs, slugify } from "../lib/epk/epk-builder-engine";
import { EPK_VIEWS, checkEpkContract, executeEpkKitPipeline } from "../lib/epk/epk-kit";
import { FULL_ARTIST } from "../tests/epk/fixtures";

const require = createRequire(import.meta.url);
function loadPlaywright() {
  for (const id of ["playwright", "/opt/node22/lib/node_modules/playwright"]) {
    try { return require(id); } catch { /* try next */ }
  }
  throw new Error("Playwright not found. Install it with `npm i -D playwright`.");
}

const MAX_PDF_PAGES = 4; // EPK Agent §7: 3 to 4 pages per view is fine

async function main() {
  const [arg, outArg] = process.argv.slice(2);
  if (!arg) throw new Error("Usage: build-epk-kit.ts <intake.json | --fixture> [outDir]");
  const raw = arg === "--fixture" ? FULL_ARTIST : JSON.parse(readFileSync(arg, "utf8"));
  const inputs = normalizeEpkInputs(raw);
  const slug = slugify(inputs.artistName || "artist");
  const out = outArg || join("epk-out", slug);
  mkdirSync(out, { recursive: true });

  const pkg = await executeEpkKitPipeline(inputs, "kit");
  const name = pkg.fileNames!;
  writeFileSync(join(out, name.html), pkg.htmlOutput);
  writeFileSync(join(out, name.brief), pkg.briefMarkdown!);
  writeFileSync(join(out, name.discography), pkg.discographyCsv || "");
  writeFileSync(join(out, `${slug}_data.json`), JSON.stringify({ ...pkg, htmlOutput: undefined, pdfPrintableHtml: undefined, kit: undefined }, null, 2));

  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const pdfBytes: Record<string, number> = {};
  const problems: string[] = [];
  try {
    for (const { id } of EPK_VIEWS) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      await page.setContent(pkg.htmlOutput, { waitUntil: "load" });
      await page.evaluate((v: string) => { location.hash = `#${v}`; }, id);
      await page.emulateMedia({ media: "print" });
      const pdf: Buffer = await page.pdf({ format: "Letter", printBackground: true, preferCSSPageSize: true });
      writeFileSync(join(out, name[`pdf_${id}`]), pdf);
      pdfBytes[id] = pdf.length;
      const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
      console.log(`${id}: ${pages} PDF page(s), ${(pdf.length / 1024).toFixed(0)} KB`);
      if (pages > MAX_PDF_PAGES) problems.push(`${id} PDF is ${pages} pages (limit ${MAX_PDF_PAGES})`);
      await page.close();
    }
  } finally {
    await browser.close();
  }

  const missing = checkEpkContract(
    { html: pkg.htmlOutput, brief: pkg.briefMarkdown, csv: pkg.discographyCsv, pdfBytes },
    { views: EPK_VIEWS.map((v) => v.id), requirePdfs: true },
  );
  console.log(`\nClaims audit: ${pkg.audit?.verdict}${pkg.audit?.findings.length ? `\n- ${pkg.audit.findings.map((f) => `${f.level}: ${f.detail}`).join("\n- ")}` : ""}`);
  console.log(`QA: ${pkg.qa?.passed ? "passed" : "FAILED"}${pkg.qa?.errors.length ? ` — ${pkg.qa.errors.join("; ")}` : ""}`);
  if (missing.length || problems.length) {
    console.error(`\nEPK contract NOT met:\n- ${[...missing, ...problems].join("\n- ")}`);
    process.exit(1);
  }
  console.log(`\nAll deliverables written to ${out}/`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
