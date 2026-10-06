/**
 * Build the full EPK Agent deliverable set for one artist, then enforce the contract.
 *
 *   npx tsx scripts/build-epk-kit.ts <intake.json> [outDir]
 *   npx tsx scripts/build-epk-kit.ts --fixture [outDir]     # fictional demo artist
 *   add --web-assets=/public/path to also write {slug}_epk.web.html, a light page that
 *   points at the local images by file name (for hosting) instead of embedding them
 *
 * Writes, under outDir (default ./epk-out/<slug>):
 *   {slug}_epk.html · {slug}_epk_{general|booking|media|brand}.pdf
 *   {slug}_brief.md · {slug}_discography.csv · {slug}_data.json
 *
 * PDFs are Letter, rendered from the HTML with Chromium (Playwright, preinstalled
 * in Claude Code cloud sessions or `npm i -D playwright`). If any contract file is
 * missing or empty the script exits 1 and names it. Nothing is delivered partial.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, extname, join, resolve } from "node:path";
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

/**
 * Local image paths in an intake (e.g. "./hero.jpg") are inlined as base64 so the kit
 * stays one self-contained file. The engine only accepts https images, so each local
 * file gets a unique https placeholder that is swapped for the data URI after the build.
 */
function inlineLocalImages(raw: Record<string, unknown>, baseDir: string): { raw: Record<string, unknown>; swap: Map<string, { dataUri: string; file: string }> } {
  const swap = new Map<string, { dataUri: string; file: string }>();
  const byFile = new Map<string, string>();
  const MIME: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif" };
  const fix = (value: unknown): unknown => {
    if (typeof value !== "string" || /^https?:\/\//i.test(value) || !MIME[extname(value).toLowerCase()]) return value;
    const file = resolve(baseDir, value);
    if (!existsSync(file)) throw new Error(`Image not found: ${value} (looked for ${file})`);
    if (!byFile.has(file)) {
      const placeholder = `https://inline.invalid/img-${byFile.size + 1}${extname(file).toLowerCase()}`;
      byFile.set(file, placeholder);
      swap.set(placeholder, { dataUri: `data:${MIME[extname(file).toLowerCase()]};base64,${readFileSync(file).toString("base64")}`, file: basename(file) });
    }
    return byFile.get(file);
  };
  const out: Record<string, unknown> = { ...raw };
  for (const key of ["heroImageUrl", "bioImageUrl", "avatarUrl", "coverUrl"]) if (key in out) out[key] = fix(out[key]);
  if (Array.isArray(out.photoUrls)) out.photoUrls = out.photoUrls.map(fix);
  if (Array.isArray(out.releases)) out.releases = out.releases.map((r) => (r && typeof r === "object" ? { ...r, coverUrl: fix((r as { coverUrl?: unknown }).coverUrl) } : r));
  return { raw: out, swap };
}

const MAX_PDF_PAGES = 4; // EPK Agent §7: 3 to 4 pages per view is fine

async function main() {
  const args = process.argv.slice(2);
  const webBase = args.find((a) => a.startsWith("--web-assets="))?.slice("--web-assets=".length).replace(/\/$/, "");
  const [arg, outArg] = args.filter((a) => !a.startsWith("--web-assets="));
  if (!arg) throw new Error("Usage: build-epk-kit.ts <intake.json | --fixture> [outDir]");
  const source = arg === "--fixture" ? FULL_ARTIST : JSON.parse(readFileSync(arg, "utf8"));
  const { raw, swap } = arg === "--fixture"
    ? { raw: source as Record<string, unknown>, swap: new Map<string, { dataUri: string; file: string }>() }
    : inlineLocalImages(source, dirname(resolve(arg)));
  const inputs = normalizeEpkInputs(raw);
  const slug = slugify(inputs.artistName || "artist");
  const out = outArg || join("epk-out", slug);
  mkdirSync(out, { recursive: true });

  const pkg = await executeEpkKitPipeline(inputs, "kit");
  const webHtml = webBase ? Array.from(swap).reduce((html, [ph, v]) => html.split(ph).join(`${webBase}/${v.file}`), pkg.htmlOutput) : "";
  swap.forEach((v, placeholder) => { pkg.htmlOutput = pkg.htmlOutput.split(placeholder).join(v.dataUri); });
  pkg.pdfPrintableHtml = pkg.htmlOutput;
  const name = pkg.fileNames!;
  writeFileSync(join(out, name.html), pkg.htmlOutput);
  if (webHtml) writeFileSync(join(out, name.html.replace(/\.html$/, ".web.html")), webHtml);
  writeFileSync(join(out, name.brief), pkg.briefMarkdown!);
  writeFileSync(join(out, name.discography), pkg.discographyCsv || "");
  writeFileSync(join(out, `${slug}_data.json`), JSON.stringify({ ...pkg, htmlOutput: undefined, pdfPrintableHtml: undefined }, null, 2));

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
