/**
 * EPK Kit — the EPK Agent output contract (§0), rendered from one saved state.
 *
 *   {slug}_epk.html          ONE self-contained file: General, Booking, Media and
 *                            Brand views as tabs with hash routing (#general …)
 *   {slug}_epk_{view}.pdf    one Letter PDF per view (scripts/build-epk-kit.ts)
 *   {slug}_brief.md          7 sections, generated from the state — never hand-written
 *   {slug}_discography.csv
 *
 * Everything here is deterministic. Counts, dates and scores are computed in
 * code; nothing is invented. Like the engine it imports, this file has no
 * server-only dependencies so the dashboard can run it in the browser.
 */
import {
  PLATFORM_LINKS,
  analyzeMusicTheme,
  articleFor,
  cityShort,
  escapeHtml,
  executeEpkBuilderPipeline,
  formatDate,
  genreList,
  hasFillerLanguage,
  isValidEmail,
  joinWords,
  releaseYear,
  roleProse,
  safeHttpsHref,
  slugify,
  sortKey,
  wordCount,
  type EpkAuditFinding,
  type EpkClaimsAudit,
  type EpkCompiledPackage,
  type EpkSubmissionInputs,
  type EpkTemplateType,
  type EpkViewId,
} from "./epk-builder-engine";

export const EPK_VIEWS: { id: EpkViewId; label: string }[] = [
  { id: "general", label: "General" },
  { id: "booking", label: "Booking" },
  { id: "media", label: "Media" },
  { id: "brand", label: "Brand" },
];

/** The brief's section headings, in the order the contract requires. */
export const EPK_BRIEF_HEADINGS = [
  "1. Storyline",
  "2. Bios",
  "3. Discography",
  "4. Sound analysis",
  "5. Engagement scorecard",
  "6. Open items",
  "7. Sources",
] as const;

/* ------------------------------------------------------------------ */
/* Storyline: origin → contrast → proof → mission, each beat with proof */
/* ------------------------------------------------------------------ */

export interface StorylineBeat {
  beat: "Origin" | "Contrast" | "Proof" | "Mission";
  text: string;
  proof: string;
}

export function buildStoryline(inputs: EpkSubmissionInputs): { beats: StorylineBeat[]; missing: string[] } {
  const beats: StorylineBeat[] = [];
  const missing: string[] = [];
  const name = inputs.artistName;
  const roles = inputs.artistType.map(roleProse);
  const city = cityShort(inputs.currentCity) || cityShort(inputs.hometown) || cityShort(inputs.birthCity);
  const releases = [...(inputs.releases || [])].sort((a, b) => sortKey(b).localeCompare(sortKey(a)));

  if (city || inputs.yearStarted) {
    const described = `${city ? `${city} ` : ""}${roles.length ? joinWords(roles) : "artist"}`;
    const who = `${name} is ${articleFor(described)} ${described}`;
    beats.push({
      beat: "Origin",
      text: `${who}${inputs.yearStarted ? `, releasing music since ${inputs.yearStarted}` : ""}.`,
      proof: "Artist-supplied: city, artist type, year started.",
    });
  } else missing.push("Storyline beat “Origin” needs a city or the year the artist started.");

  const contrast = inputs.musicTheme?.trim() || (inputs.influences?.trim() ? `Influences: ${inputs.influences.trim()}` : "");
  if (contrast) {
    beats.push({ beat: "Contrast", text: contrast.replace(/([^.!?])$/, "$1."), proof: "Artist-supplied: music theme / influences." });
  } else missing.push("Storyline beat “Contrast” needs a sentence on what makes the sound different, or the artist's influences.");

  const proofBits: string[] = [];
  const proofSrc: string[] = [];
  if (releases.length) {
    const latest = releases[0];
    proofBits.push(`${releases.length} release${releases.length === 1 ? "" : "s"} listed, the latest being “${latest.title}”${releaseYear(latest) ? ` (${releaseYear(latest)})` : ""}`);
    proofSrc.push(safeHttpsHref(latest.url) || "artist-supplied release list");
  }
  if (inputs.pressQuotes?.length) {
    proofBits.push(`press from ${joinWords(inputs.pressQuotes.map((q) => q.outlet))}`);
    proofSrc.push(...inputs.pressQuotes.map((q) => safeHttpsHref(q.url) || `${q.outlet} (artist-supplied)`));
  }
  if (inputs.pastCollaborations) { proofBits.push(`collaborations: ${inputs.pastCollaborations.replace(/\.$/, "")}`); proofSrc.push("artist-supplied collaborations"); }
  if (inputs.shows?.length) { proofBits.push(`${inputs.shows.length} show${inputs.shows.length === 1 ? "" : "s"} listed`); proofSrc.push("artist-supplied show list"); }
  if (proofBits.length) beats.push({ beat: "Proof", text: `${proofBits.join("; ")}.`, proof: proofSrc.join(" · ") });
  else missing.push("Storyline beat “Proof” needs at least one release, press quote, collaboration or show.");

  if (inputs.artistIdentity?.trim()) {
    beats.push({ beat: "Mission", text: inputs.artistIdentity.trim().replace(/([^.!?])$/, "$1."), proof: "Artist-supplied: artist identity." });
  } else missing.push("Storyline beat “Mission” needs the artist's own one-line identity or mission.");

  return { beats, missing };
}

/* ------------------------------------------------------------------ */
/* Claims audit (deterministic first)                                  */
/* ------------------------------------------------------------------ */

const PLACEHOLDER = /lorem ipsum|\bTODO\b|\bTBD\b|__X__|\[insert|\{\{[^}]{1,40}\}\}/i;

const numberTokens = (text: string): string[] =>
  (text.match(/\d[\d,.]*/g) || []).map((t) => t.replace(/[.,]+$/, "").replace(/,/g, ""));

export function auditEpkClaims(
  inputs: EpkSubmissionInputs,
  pkg: Pick<EpkCompiledPackage, "bios">,
  storylineMissing: string[],
  html: string,
): EpkClaimsAudit {
  const findings: EpkAuditFinding[] = [];
  const b = pkg.bios;
  const copy: [string, string | undefined][] = [
    ["tagline", b.tagline], ["headline", b.headline], ["short bio", b.shortBio],
    ["standard bio", b.standardBio], ["long bio", b.longBio], ["press pitch", b.pressPitch],
  ];

  // 1. Every number in the copy must exist in the source facts.
  const facts = new Set<string>(numberTokens(JSON.stringify(inputs)));
  const releases = inputs.releases || [];
  facts.add(String(releases.length));
  facts.add(String(PLATFORM_LINKS.filter(([k, , kind]) => kind === "music" && safeHttpsHref(inputs[k] as string | undefined)).length));
  for (const [label, text] of copy) {
    for (const n of numberTokens(text || "")) {
      if (!facts.has(n)) findings.push({ level: "fail", rule: "number-has-source", detail: `${label} contains “${n}”, which is not in the artist's facts.` });
    }
  }

  // 2. Banned phrases in anything the kit says about the artist.
  for (const [label, text] of copy) {
    if (hasFillerLanguage(text)) findings.push({ level: "fail", rule: "banned-phrase", detail: `${label} uses filler or an unsupported superlative. Replace it with a specific fact.` });
  }

  // 3. Placeholders.
  const leftover = html.match(PLACEHOLDER);
  if (leftover) findings.push({ level: "fail", rule: "placeholder", detail: `The kit contains “${leftover[0]}”.` });

  // 4. Contact + short bio checks.
  if (!isValidEmail(inputs.emailAddress)) findings.push({ level: "fail", rule: "valid-email", detail: "The booking email is missing or not a valid address." });
  if (b.shortBio && !b.shortBio.toLowerCase().includes(inputs.artistName.toLowerCase())) {
    findings.push({ level: "warn", rule: "name-in-short-bio", detail: "The short bio does not name the artist." });
  }

  // 4b. Generic tagline or headline: filler that could describe any artist.
  const GENERIC = /\b(rising star|unique sound|next big thing|taking the (music )?world by storm|one to watch|breaking boundaries|redefin\w+|like no other|sound of the future|musical journey)\b/i;
  const anchors = [inputs.artistName, (inputs as { genreMain?: string }).genreMain, (inputs as { city?: string }).city, ...releases.map((r) => r.title)]
    .filter(Boolean).flatMap((v) => String(v).toLowerCase().split(/[^a-z0-9]+/)).filter((w) => w.length >= 4);
  for (const [label, text] of [["tagline", b.tagline], ["headline", b.headline]] as const) {
    if (!text) continue;
    const lower = text.toLowerCase();
    if (GENERIC.test(text) || (anchors.length > 0 && !anchors.some((w) => lower.includes(w)))) {
      findings.push({ level: "warn", rule: "generic-" + label, detail: `The ${label} could describe almost any artist. Name something specific: a release, a place, a sound or a number from the facts.` });
    }
  }

  // 5. Bio lengths (targets 25 / 150 / 300 words, ±40%).
  const within = (text: string | undefined, target: number) => { const w = wordCount(text || ""); return w >= target * 0.6 && w <= target * 1.4; };
  for (const [label, text, target] of [["short bio", b.shortBio, 25], ["standard bio", b.standardBio, 150], ["long bio", b.longBio, 300]] as const) {
    if (!within(text, target)) findings.push({ level: "warn", rule: "bio-length", detail: `The ${label} is ${wordCount(text || "")} words (target about ${target}). Add facts rather than filler.` });
  }

  // 6. Storyline beats without enough facts.
  for (const m of storylineMissing) findings.push({ level: "warn", rule: "storyline-proof", detail: m });

  const checked = ["numbers trace to facts", "banned phrases", "placeholders", "valid email", "name in short bio", "generic tagline", "bio lengths", "storyline proof"];
  const verdict: EpkClaimsAudit["verdict"] = findings.some((f) => f.level === "fail") ? "BLOCK"
    : findings.length ? "WARN"
    : "UNADJUDICATED";
  return { verdict, findings, checked };
}

/* ------------------------------------------------------------------ */
/* Brief: deterministic, 7 sections                                    */
/* ------------------------------------------------------------------ */

function mdCell(value: string | number | undefined): string {
  return String(value ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
}

export function collectSources(inputs: EpkSubmissionInputs): { fact: string; url: string }[] {
  const out: { fact: string; url: string }[] = [];
  const add = (fact: string, raw: string | undefined) => {
    const url = safeHttpsHref(raw);
    if (url && !out.some((s) => s.url === url)) out.push({ fact, url });
  };
  for (const [key, platform] of PLATFORM_LINKS) add(`${platform} profile`, inputs[key] as string | undefined);
  for (const r of inputs.releases || []) add(`Release: ${r.title}`, r.url);
  for (const q of inputs.pressQuotes || []) add(`Press quote: ${q.outlet}`, q.url);
  (inputs.pressLinks || []).forEach((u, i) => add(`Press coverage ${i + 1}`, u));
  for (const s of inputs.shows || []) add(`Show: ${s.venue}`, s.url);
  (inputs.additionalLinks || []).forEach((u, i) => add(`Additional link ${i + 1}`, u));
  return out;
}

export function generateEpkBrief(pkg: EpkCompiledPackage, audit: EpkClaimsAudit, storyline: ReturnType<typeof buildStoryline>): string {
  const inputs = pkg.inputs;
  const theme = analyzeMusicTheme(inputs);
  const en = pkg.engagement;
  const lines: string[] = [];
  const h = (t: string) => lines.push("", `## ${t}`, "");

  lines.push(`# ${inputs.artistName} — EPK brief`, "", `Generated from the saved kit state on ${pkg.createdAt.slice(0, 10)}. Claims audit: **${audit.verdict}**.`);

  h(EPK_BRIEF_HEADINGS[0]);
  if (storyline.beats.length) lines.push(...storyline.beats.map((b) => `- **${b.beat}:** ${b.text}\n  - Proof: ${b.proof}`));
  else lines.push("Not enough facts to tell a story yet. See Open items.");

  h(EPK_BRIEF_HEADINGS[1]);
  lines.push(`**Tagline:** ${pkg.bios.tagline}`, "");
  if (pkg.bios.headline) lines.push(`**Headline:** ${pkg.bios.headline}`, "");
  lines.push(
    `### Short (${wordCount(pkg.bios.shortBio)} words, target 25)`, "", pkg.bios.shortBio, "",
    `### Standard (${wordCount(pkg.bios.standardBio || "")} words, target 150)`, "", pkg.bios.standardBio || "", "",
    `### Long (${wordCount(pkg.bios.longBio || "")} words, target 300)`, "", pkg.bios.longBio || "",
  );
  if (pkg.bios.pressPitch) lines.push("", "### Press pitch", "", pkg.bios.pressPitch);

  h(EPK_BRIEF_HEADINGS[2]);
  if (pkg.discography.length) {
    lines.push("| Title | Type | Released | Label | Tracks | Link |", "|---|---|---|---|---|---|",
      ...pkg.discography.map((t) => `| ${mdCell(t.title)} | ${mdCell(t.type)} | ${mdCell(formatDate(t.releaseDate) || t.releaseYear)} | ${mdCell(t.label)} | ${mdCell(t.trackCount)} | ${mdCell(t.url)} |`));
  } else lines.push("No releases entered.");

  h(EPK_BRIEF_HEADINGS[3]);
  lines.push(
    "_Analysis by the EPK builder, not artist-stated fact._", "",
    `- **Style:** ${theme.styleSummary}`,
    `- **Genre tags:** ${genreList(inputs).join(", ") || "Not provided"}`,
    `- **Influences:** ${theme.sonicComparison}`,
    "- **Basis:** titles, genre tags and credits the artist supplied. No audio was measured. Tempo and key from 30-second previews are indicative only (tempo can double-count; key confidence can be low).",
  );

  h(EPK_BRIEF_HEADINGS[4]);
  if (en?.status === "scored") {
    lines.push(`**Score: ${en.score}/100** (analysis, not a platform figure).`, "",
      "| Platform | Followers | Engagement rate | Posts / 30 days | Platform score |", "|---|---|---|---|---|",
      ...en.inputs.map((r) => `| ${mdCell(r.platform)} | ${r.followers} | ${(r.engagementRate * 100).toFixed(2)}% | ${r.postsLast30Days ?? "n/a"} | ${r.score} |`),
      "", `Method: ${en.method}`);
  } else {
    lines.push("**Insufficient data.** The score is kept out of the EPK.", "",
      "A score needs follower counts plus recent-post averages (likes, comments, shares) on at least 2 platforms.",
      ...(en?.inputs.length ? ["", `Platforms with usable data: ${en.inputs.map((r) => r.platform).join(", ")}.`] : []));
  }

  h(EPK_BRIEF_HEADINGS[5]);
  const open: string[] = [
    `Confirm the booking email is the artist's own inbox: ${inputs.emailAddress}.`,
    ...(pkg.qa?.warnings || []).filter((w) => !w.startsWith("Claims audit:")),
    ...storyline.missing,
    ...audit.findings.map((f) => `Claims audit (${f.level}): ${f.detail}`),
    ...(inputs.pressQuotes?.length ? [] : ["Press section is omitted: add a real quote and its outlet."]),
    ...(inputs.shows?.length ? [] : ["Shows section is omitted: add past or upcoming shows."]),
    ...(inputs.technicalRider || inputs.performanceRider ? [] : ["Rider section is omitted: add a technical rider."]),
    "Confirm you own the usage rights for every photo and cover image in the kit.",
    ...(pkg.qa?.assumptions || []),
  ];
  lines.push(...Array.from(new Set(open)).map((o) => `- [ ] ${o}`));

  h(EPK_BRIEF_HEADINGS[6]);
  const sources = collectSources(inputs);
  lines.push(...(sources.length ? sources.map((s) => `- ${s.fact}: ${s.url}`) : ["- Artist-supplied intake only. No links were provided."]));

  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

/* ------------------------------------------------------------------ */
/* One file, four views                                                */
/* ------------------------------------------------------------------ */

const KIT_CSS = `
.view[hidden]{display:none}
.views{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:60;display:flex;gap:2px;padding:4px;background:var(--c-nav);border:var(--bw) solid var(--c-line);border-radius:var(--r-pill);backdrop-filter:blur(10px);max-width:calc(100vw - 24px)}
.views a{padding:10px 18px;border-radius:var(--r-pill);font-size:var(--fs-micro);letter-spacing:var(--tr-label);text-transform:uppercase;font-weight:var(--fw-bold);color:var(--c-muted);transition:background var(--t-fast),color var(--t-fast)}
.views a:hover{color:var(--c-paper)}
.views a[aria-current="page"]{background:var(--c-accent);color:var(--c-on-accent)}
@media screen and (max-width:820px){.views a{padding:10px 12px}}
@media print{.views{display:none}.credits,.credit,.stat,.stats,.tile,.chips,.booking{break-inside:avoid;page-break-inside:avoid}h2,h3{break-after:avoid;page-break-after:avoid}[id$="-listen"],[id$="-shows"],[id$="-press"],[id$="-rider"],[id$="-audience"],[id$="-glance"],[id$="-bios"],[id$="-fit"]{page-break-inside:avoid}}`;

const KIT_JS = `(function(){
var V=${JSON.stringify(EPK_VIEWS.map((v) => v.id))},L=${JSON.stringify(Object.fromEntries(EPK_VIEWS.map((v) => [v.id, v.label])))},T=document.title.split(' — ')[0];
function view(h){if(V.indexOf(h)>-1)return h;for(var i=0;i<V.length;i++)if(h.indexOf(V[i]+'-')===0)return V[i];return 'general'}
function route(){var h=decodeURIComponent((location.hash||'').slice(1)),v=view(h);
V.forEach(function(x){document.getElementById(x).hidden=x!==v});
Array.prototype.forEach.call(document.querySelectorAll('.views a'),function(a){a.setAttribute('aria-current',a.getAttribute('data-view')===v?'page':'false')});
document.body.setAttribute('data-view',v);document.title=T+' — '+L[v]+' EPK';
var t=h&&h!==v?document.getElementById(h):null;if(t)t.scrollIntoView();else window.scrollTo(0,0)}
addEventListener('hashchange',route);route();
addEventListener('scroll',function(){var s=scrollY>40;Array.prototype.forEach.call(document.querySelectorAll('.nav'),function(n){n.classList.toggle('nav--solid',s)})});
})();`;

const prefix = (html: string, view: string) =>
  html
    .replace(/\bid="([^"]+)"/g, (_, id) => `id="${view}-${id}"`)
    .replace(/href="#([^"]+)"/g, (_, id) => `href="#${view}-${id}"`);

function part(html: string, re: RegExp, what: string): string {
  const m = html.match(re);
  if (!m) throw new Error(`EPK kit: could not find ${what} in a rendered view.`);
  return m[1] ?? m[0];
}

export function composeKitHtml(viewHtml: Record<EpkViewId, string>, inputs: EpkSubmissionInputs): string {
  const base = viewHtml.general;
  const css = part(base, /<style>([\s\S]*?)<\/style>/, "stylesheet");
  const footer = part(base, /<footer[\s\S]*?<\/footer>/, "footer");
  const title = part(base, /<title>([\s\S]*?)<\/title>/, "title");
  const e = escapeHtml;
  const genres = genreList(inputs);
  const description = `Electronic press kit for ${inputs.artistName}${genres.length ? `, ${genres.join(", ")}` : ""}${inputs.currentCity ? ` from ${inputs.currentCity}` : ""}: general, booking, media and brand views.`;
  const ogImage = base.match(/<meta property="og:image"[^>]*>/)?.[0] || "";
  const ogDesc = part(base, /<meta property="og:description" content="([^"]*)">/, "og description");
  // Keep the chosen frame and spacing on the combined kit (QA and print read them).
  const designAttrs = (base.match(/<body[^>]*>/)?.[0].match(/ data-epk-(?:family|density)="[a-z-]+"/g) || []).join("");

  const views = EPK_VIEWS.map(({ id, label }) => {
    const nav = part(viewHtml[id], /<nav class="nav"[\s\S]*?<\/nav>/, "nav");
    const main = part(viewHtml[id], /<main id="main">([\s\S]*?)<\/main>/, "main");
    return `<div class="view" id="${id}" role="region" aria-label="${e(label)} view"${id === "general" ? "" : " hidden"}>
${prefix(nav, id)}
${prefix(main, id)}
</div>`;
  }).join("\n");

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${e(description)}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${ogDesc}">
<meta property="og:type" content="website">${ogImage ? `\n${ogImage}` : ""}
<style>${css}${KIT_CSS}</style></head><body data-view="general"${designAttrs}>
<a class="skip" href="#kit-main">Skip to content</a>
<main id="kit-main">
${views}
</main>
${footer}
<nav class="views" aria-label="Audience views">${EPK_VIEWS.map((v) => `<a href="#${v.id}" data-view="${v.id}"${v.id === "general" ? ' aria-current="page"' : ""}>${v.label}</a>`).join("")}</nav>
<script>${KIT_JS}</script>
</body></html>`;
}

/* ------------------------------------------------------------------ */
/* Pipeline                                                            */
/* ------------------------------------------------------------------ */

/**
 * Build the complete EPK Agent package. `template: "kit"` (default) renders all
 * four audience views into one file; any other template keeps the single-view
 * page but still emits the brief, CSV and claims audit.
 */
export async function executeEpkKitPipeline(
  rawInputs: EpkSubmissionInputs,
  template: EpkTemplateType = "kit",
): Promise<EpkCompiledPackage> {
  const first = await executeEpkBuilderPipeline(rawInputs, template === "kit" ? "general" : template);
  const pkg: EpkCompiledPackage = { ...first, templateType: template };
  const slug = slugify(pkg.inputs.artistName);

  if (template === "kit") {
    // One design system for the whole kit: every view shares the general accent.
    const shared = { ...pkg.inputs, creativeBrief: { ...pkg.inputs.creativeBrief, family: pkg.creativeDirection?.family }, accentColor: pkg.designSystem.accentColor };
    const viewHtml = {} as Record<EpkViewId, string>;
    for (const { id } of EPK_VIEWS) viewHtml[id] = (await executeEpkBuilderPipeline(shared, id)).htmlOutput;
    pkg.htmlOutput = composeKitHtml(viewHtml, pkg.inputs);
    pkg.pdfPrintableHtml = pkg.htmlOutput;
    pkg.kit = { views: EPK_VIEWS.map((v) => v.id) };
  }

  const storyline = buildStoryline(pkg.inputs);
  const audit = auditEpkClaims(pkg.inputs, pkg, storyline.missing, pkg.htmlOutput);
  pkg.audit = audit;
  if (pkg.qa) {
    for (const f of audit.findings) {
      if (f.level === "fail") pkg.qa.errors.push(`Claims audit: ${f.detail}`);
      else if (f.rule !== "storyline-proof") pkg.qa.warnings.push(`Claims audit: ${f.detail}`);
    }
    pkg.qa.checks.push({ name: "Claims audit", ok: audit.verdict !== "BLOCK", detail: audit.verdict });
    pkg.qa.passed = pkg.qa.errors.length === 0;
  }
  pkg.briefMarkdown = generateEpkBrief(pkg, audit, storyline);
  pkg.fileNames = {
    ...pkg.fileNames,
    html: `${slug}_epk.html`,
    brief: `${slug}_brief.md`,
    discography: `${slug}_discography.csv`,
    pdf: `${slug}_epk_${template === "kit" ? "general" : template}.pdf`,
    ...(template === "kit" ? Object.fromEntries(EPK_VIEWS.map((v) => [`pdf_${v.id}`, `${slug}_epk_${v.id}.pdf`])) : {}),
  };
  return pkg;
}

/* ------------------------------------------------------------------ */
/* Contract check (§0): fail loudly, name what is missing              */
/* ------------------------------------------------------------------ */

export interface EpkDeliverables {
  html?: string;
  brief?: string;
  csv?: string;
  /** View → PDF size in bytes. Required when `requirePdfs` is set. */
  pdfBytes?: Partial<Record<EpkViewId | "single", number>>;
}

export function checkEpkContract(files: EpkDeliverables, opts: { views: (EpkViewId | "single")[]; requirePdfs: boolean }): string[] {
  const missing: string[] = [];
  if (!files.html?.trim()) missing.push("HTML kit ({slug}_epk.html) is missing or empty");
  else if (opts.views.length > 1) {
    for (const v of opts.views) if (!new RegExp(`id="${v}"`).test(files.html)) missing.push(`HTML kit has no “${v}” view`);
  }
  if (opts.requirePdfs) {
    for (const v of opts.views) if (!(files.pdfBytes?.[v] && files.pdfBytes[v]! > 1000)) missing.push(`PDF for the ${v} view ({slug}_epk_${v}.pdf) is missing or empty`);
  }
  if (!files.brief?.trim()) missing.push("Brief ({slug}_brief.md) is missing or empty");
  else {
    let at = -1;
    for (const heading of EPK_BRIEF_HEADINGS) {
      const i = files.brief.indexOf(`## ${heading}`);
      if (i === -1) missing.push(`Brief is missing the section “${heading}”`);
      else if (i < at) missing.push(`Brief section “${heading}” is out of order`);
      else at = i;
    }
  }
  if (!files.csv?.trim()) missing.push("Discography CSV ({slug}_discography.csv) is missing or empty");
  return missing;
}
