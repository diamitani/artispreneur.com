import test from "node:test";
import assert from "node:assert/strict";
import {
  EPK_TEMPLATES,
  executeEpkBuilderPipeline,
  missingRequiredFields,
  normalizeEpkInputs,
  type EpkSubmissionInputs,
} from "../../lib/epk/epk-builder-engine";
import { EPK_BRIEF_HEADINGS, EPK_VIEWS, checkEpkContract, executeEpkKitPipeline } from "../../lib/epk/epk-kit";
import { FULL_ARTIST, SPARSE_ARTIST } from "./fixtures";

const PLACEHOLDER = /\{\{[^}]+\}\}|__[A-Z]+__|\[CONFIRM/;

test("full artist builds every section with no placeholders and passes QA", async () => {
  const epk = await executeEpkBuilderPipeline(FULL_ARTIST, "general");
  const html = epk.htmlOutput;
  assert.equal(epk.qa?.passed, true, JSON.stringify(epk.qa?.errors));
  assert.doesNotMatch(html, PLACEHOLDER);
  for (const id of ["about", "music", "press", "shows", "rider", "listen", "book"]) {
    assert.match(html, new RegExp(`id="${id}"`), `missing section #${id}`);
  }
  assert.equal((html.match(/class="card"/g) || []).length, 3, "three featured release cards");
  assert.equal((html.match(/class="stat"/g) || []).length, 4, "four stat tiles");
  assert.match(html, /class="ticker"/);
  assert.match(html, /Nova <em>Reyes<\/em>/);
  assert.match(html, /mailto:booking@novareyes\.example\?subject=/);
  assert.match(html, /Watch on YouTube →/);
  assert.doesNotMatch(html, /555-0100/, "phone stays private by default");
  assert.ok(epk.discography.length === 5 && epk.discography[0].title === "Go West Young Man", "newest release first");
  assert.match(epk.discographyCsv || "", /^title,type,release_date/);
  assert.ok(epk.bios.shortBio.split(/\s+/).length <= 50);
  assert.match(epk.enhancedMarkdown, /## BIOS/);
  assert.ok(epk.fileNames?.html.endsWith("_epk.html"));
});

test("sparse artist (name + genre + email) still builds a clean kit and explains what's missing", async () => {
  const epk = await executeEpkBuilderPipeline(SPARSE_ARTIST, "general");
  assert.equal(epk.qa?.passed, true);
  assert.doesNotMatch(epk.htmlOutput, PLACEHOLDER);
  assert.doesNotMatch(epk.htmlOutput, /class="stat"/, "no vanity stats when nothing is verifiable");
  assert.doesNotMatch(epk.htmlOutput, /class="ticker"/);
  assert.doesNotMatch(epk.htmlOutput, /<img/);
  assert.match(epk.htmlOutput, /<!-- PRESS QUOTES: add when available -->/);
  const warnings = epk.qa!.warnings.join(" ");
  assert.match(warnings, /press photo/);
  assert.match(warnings, /No releases/);
  assert.match(warnings, /streaming link/);
});

test("every template renders and passes QA", async () => {
  for (const t of EPK_TEMPLATES) {
    const epk = await executeEpkBuilderPipeline(FULL_ARTIST, t);
    assert.equal(epk.templateType, t);
    assert.equal(epk.qa?.passed, true, `${t}: ${epk.qa?.errors.join("; ")}`);
    assert.doesNotMatch(epk.htmlOutput, PLACEHOLDER);
  }
});

test("hostile input is escaped and unsafe links dropped", async () => {
  const epk = await executeEpkBuilderPipeline({
    ...SPARSE_ARTIST,
    artistName: `<script>alert(1)</script>"x`,
    spotifyLink: "javascript:alert(1)",
    heroImageUrl: "http://insecure.example/a.jpg",
    releases: [{ title: "<img src=x onerror=alert(1)>", url: "data:text/html,hi", coverUrl: "https://ok.example/a.jpg\" onerror=\"x" }],
  }, "general");
  assert.doesNotMatch(epk.htmlOutput, /<script>alert/);
  assert.doesNotMatch(epk.htmlOutput, /<img src=x/);
  assert.doesNotMatch(epk.htmlOutput, /javascript:|data:text|http:\/\/insecure/);
  assert.doesNotMatch(epk.htmlOutput, /" onerror="/);
});

test("required-field gate catches missing name, genre and bad email", () => {
  assert.deepEqual(missingRequiredFields(normalizeEpkInputs({})), ["artistName", "genreMain", "emailAddress"]);
  assert.deepEqual(missingRequiredFields(normalizeEpkInputs({ artistName: "A", genreMain: "Pop", emailAddress: "not-an-email" })), ["emailAddress"]);
});

test("missing email is reported as a QA error rather than replaced with a placeholder", async () => {
  const epk = await executeEpkBuilderPipeline({ ...SPARSE_ARTIST, emailAddress: "" }, "general");
  assert.equal(epk.qa?.passed, false);
  assert.match(epk.qa!.errors.join(" "), /emailAddress/);
  assert.doesNotMatch(epk.htmlOutput, /artispreneur\.com/);
});

test("engagement score: never shows zero followers; needs two platforms", async () => {
  const one = await executeEpkBuilderPipeline({
    ...FULL_ARTIST,
    socialStats: [{ platform: "Instagram", followers: 0, avgLikes: 10 }, { platform: "TikTok", followers: 5000, avgLikes: 200, avgComments: 20 }],
  }, "brand");
  assert.equal(one.engagement?.status, "insufficient_data");
  assert.doesNotMatch(one.htmlOutput, /\b0 followers/);
  assert.doesNotMatch(one.htmlOutput, /id="audience"/);

  const two = await executeEpkBuilderPipeline({
    ...FULL_ARTIST,
    socialStats: [
      { platform: "Instagram", followers: 12000, avgLikes: 600, avgComments: 40, postsLast30Days: 12 },
      { platform: "TikTok", followers: 30000, avgLikes: 900, avgComments: 30, avgShares: 50 },
    ],
  }, "brand");
  assert.equal(two.engagement?.status, "scored");
  assert.ok(two.engagement!.score! > 0 && two.engagement!.score! <= 100);
  assert.match(two.htmlOutput, /id="audience"/);
  assert.match(two.htmlOutput, /12K/);
});

test("garbage-typed JSON never throws", async () => {
  const garbage = {
    artistName: 42, genreMain: ["x"], artistType: "Producer, DJ", releases: "nope",
    pressQuotes: [{ quote: "" }], shows: [null], socialStats: [{ platform: "IG", followers: "-5" }],
    photoUrls: "https://a.example/1.jpg", emailAddress: "a@b.co", accentColor: "red",
  } as unknown as EpkSubmissionInputs;
  const epk = await executeEpkBuilderPipeline(garbage, "nonsense" as never);
  assert.equal(epk.templateType, "general");
  assert.deepEqual(epk.inputs.artistType, ["Producer", "DJ"]);
  assert.ok(epk.htmlOutput.startsWith("<!DOCTYPE html>"));
});

test("custom accent is used only when legible", async () => {
  const good = await executeEpkBuilderPipeline({ ...SPARSE_ARTIST, accentColor: "#22d3ee" }, "general");
  assert.equal(good.designSystem.accentColor, "#22D3EE");
  const dark = await executeEpkBuilderPipeline({ ...SPARSE_ARTIST, accentColor: "#111111" }, "general");
  assert.equal(dark.designSystem.accentColor, "#C9A24B");
  assert.match(dark.qa!.warnings.join(" "), /too dark/);
});

test("One Must Act readiness: sparse kit is stage 0 with foundation actions; full kit multiplies", async () => {
  const sparse = await executeEpkBuilderPipeline(SPARSE_ARTIST, "general");
  const r0 = sparse.qa!.readiness!;
  assert.equal(r0.stage, "0");
  assert.ok(r0.score <= 50, "multipliers can't count before the foundation is whole");
  assert.match(r0.nextActions[0], /press photo/);

  const full = await executeEpkBuilderPipeline(FULL_ARTIST, "general");
  const r1 = full.qa!.readiness!;
  assert.ok(["2-99", "100"].includes(r1.stage), r1.stage);
  assert.ok(r1.foundation.every((f) => f.done));
  assert.ok(r1.score > 75, String(r1.score));

  const booking = await executeEpkBuilderPipeline({ ...FULL_ARTIST, shows: [], technicalRider: undefined }, "booking");
  assert.match(booking.qa!.readiness!.nextActions.join(" "), /shows|rider/i, "booking kit prioritizes shows and rider");
});

test("Jev anti-slop words in a bio draft are flagged", async () => {
  const epk = await executeEpkBuilderPipeline({ ...SPARSE_ARTIST, draftBio: "Solis is a talented artist on a unique journey to delve into a tapestry of sound." }, "general");
  assert.match(epk.qa!.warnings.join(" "), /filler/);
});

test("premium layout: no-photo hero is compact with a watermark, fact sheet fills the about column", async () => {
  const epk = await executeEpkBuilderPipeline(normalizeEpkInputs({
    artistName: "Nova Reign", genreMain: "R&B / Soul", currentCity: "Atlanta, GA", yearStarted: "2021",
    emailAddress: "booking@novareign.example",
    releases: [{ title: "Slow Bloom", type: "EP", year: "2025" }, { title: "Back Porch", type: "Single", year: "2024" }],
  }), "general");
  const html = epk.htmlOutput;
  assert.match(html, /class="hero hero--noimg"/);
  assert.match(html, /class="hero__mark" aria-hidden="true">NR</);
  assert.match(html, /class="hero__meta"><span>Based in <b>Atlanta<\/b><\/span><span>Since <b>2021<\/b><\/span><span>Latest <b>Slow Bloom \(2025\)<\/b>/);
  assert.match(html, /class="wrap bio bio--facts"/);
  assert.match(html, /<dt>Booking<\/dt><dd>booking@novareign\.example<\/dd>/);
  assert.equal(epk.qa?.passed, true, JSON.stringify(epk.qa?.errors));
});

test("photos are CSS backgrounds: a broken link never shows browser error text, and URLs cannot break out", async () => {
  const epk = await executeEpkBuilderPipeline(normalizeEpkInputs({
    artistName: "Nova Reign", genreMain: "R&B", emailAddress: "booking@novareign.example",
    heroImageUrl: "https://img.example/a b'(x).jpg",
    releases: [{ title: "Slow Bloom", coverUrl: "https://img.example/c.jpg?x=1&y=2" }],
  }), "general");
  const html = epk.htmlOutput;
  assert.doesNotMatch(html, /<img\b/);
  assert.match(html, /role="img" aria-label="Nova Reign, press photo" style="background-image:url\('https:\/\/img\.example\/a%20b%27%28x%29\.jpg'\)"/);
  assert.match(html, /url\('https:\/\/img\.example\/c\.jpg\?x=1&amp;y=2'\)/);
  assert.match(html, /class="card__art card__art--empty"><span aria-hidden="true">SB<\/span><div class="card__img"/, "initials sit behind the cover as a fallback");
});

/* ---- EPK Agent output contract: one kit, four views, brief, CSV, claims audit ---- */

const VIEW_IDS = EPK_VIEWS.map((v) => v.id);

test("kit: one file with four routed views, unique ids and a switcher", async () => {
  const epk = await executeEpkKitPipeline(FULL_ARTIST);
  const html = epk.htmlOutput;
  assert.equal(epk.templateType, "kit");
  assert.deepEqual(epk.kit?.views, VIEW_IDS);
  for (const v of VIEW_IDS) {
    assert.match(html, new RegExp(`<div class="view" id="${v}"`), `missing #${v} view`);
    assert.match(html, new RegExp(`href="#${v}" data-view="${v}"`), `missing #${v} tab`);
    assert.match(html, new RegExp(`id="${v}-book"`), `${v} booking anchor is not namespaced`);
    assert.match(html, new RegExp(`href="#${v}-book"`), `${v} booking link is not namespaced`);
  }
  const ids = (html.match(/\sid="([^"]+)"/g) || []).map((m) => m.slice(5, -1));
  assert.equal(ids.length, new Set(ids).size, "no duplicate ids across views");
  assert.equal((html.match(/<script>/g) || []).length, 1, "only the router script");
  assert.match(html, /addEventListener\('hashchange'/);
  assert.match(html, /id="kit-main"/);
  assert.doesNotMatch(html, PLACEHOLDER);
  assert.equal(epk.qa?.passed, true, JSON.stringify(epk.qa?.errors));
  assert.equal(epk.kit && Object.keys(epk.kit).join(), "views", "saved packages do not carry per-view HTML copies");
});

test("kit: one design system — every view shares one accent", async () => {
  const html = (await executeEpkKitPipeline(FULL_ARTIST)).htmlOutput;
  assert.equal((html.match(/<style>/g) || []).length, 1);
  assert.equal((html.match(/--c-accent:/g) || []).length, 1);
});

test("kit: brief has the seven sections in order and sources every link", async () => {
  const epk = await executeEpkKitPipeline(FULL_ARTIST);
  const brief = epk.briefMarkdown!;
  let at = -1;
  for (const h of EPK_BRIEF_HEADINGS) {
    const i = brief.indexOf(`## ${h}`);
    assert.ok(i > at, `section "${h}" missing or out of order`);
    at = i;
  }
  assert.match(brief, /Proof: .*press\.example\.com/);
  assert.match(brief, /\| Too Original \| Album \| Dec 25, 2020/);
  assert.match(brief, /No audio was measured/);
  assert.match(brief, /Insufficient data/);
  assert.match(brief, /- Spotify profile: https:\/\/open\.spotify\.com/);
  assert.equal(epk.fileNames?.brief, "nova-reyes_brief.md");
  assert.equal(epk.fileNames?.pdf_booking, "nova-reyes_epk_booking.pdf");
  assert.equal(epk.fileNames?.html, "nova-reyes_epk.html");
  assert.equal((brief.match(/Claims audit \(warn\): The standard bio/g) || []).length, 1, "no duplicate open items");
});

test("kit: contract passes with every file and names exactly what is missing", async () => {
  const epk = await executeEpkKitPipeline(FULL_ARTIST);
  const good = { html: epk.htmlOutput, brief: epk.briefMarkdown, csv: epk.discographyCsv, pdfBytes: { general: 5e4, booking: 5e4, media: 5e4, brand: 5e4 } };
  assert.deepEqual(checkEpkContract(good, { views: VIEW_IDS, requirePdfs: true }), []);
  const broken = checkEpkContract({ ...good, brief: "# only a title", csv: "", pdfBytes: { general: 5e4 } }, { views: VIEW_IDS, requirePdfs: true });
  assert.match(broken.join("\n"), /PDF for the booking view/);
  assert.match(broken.join("\n"), /Brief is missing the section “1\. Storyline”/);
  assert.match(broken.join("\n"), /Discography CSV/);
  assert.match(checkEpkContract({}, { views: VIEW_IDS, requirePdfs: false }).join("\n"), /HTML kit/);
});

test("kit: sparse artist still gets every file, with beats and sections listed as open items", async () => {
  const epk = await executeEpkKitPipeline(SPARSE_ARTIST);
  assert.deepEqual(checkEpkContract({ html: epk.htmlOutput, brief: epk.briefMarkdown, csv: epk.discographyCsv }, { views: VIEW_IDS, requirePdfs: false }), []);
  assert.match(epk.briefMarkdown!, /Storyline beat “Proof” needs/);
  assert.match(epk.briefMarkdown!, /Press section is omitted/);
  assert.notEqual(epk.audit?.verdict, "BLOCK");
});

test("claims audit: banned phrases block the kit and fail QA", async () => {
  const epk = await executeEpkKitPipeline({ ...SPARSE_ARTIST, draftBio: "Solis is an award-winning singer with 40 million streams and a legendary live show in Atlanta." });
  assert.equal(epk.audit?.verdict, "BLOCK");
  const rules = epk.audit!.findings.map((f) => f.rule);
  assert.ok(rules.includes("banned-phrase"));
  assert.equal(epk.qa?.passed, false);
  assert.match(epk.qa!.errors.join(" "), /Claims audit/);
});

test("claims audit: numbers the artist supplied are accepted, clean kits are UNADJUDICATED, never PASS", async () => {
  const epk = await executeEpkKitPipeline({ ...FULL_ARTIST, draftBio: undefined });
  assert.ok(!epk.audit!.findings.some((f) => f.rule === "number-has-source"));
  assert.ok(["WARN", "UNADJUDICATED"].includes(epk.audit!.verdict));
});

test("kit: hostile input stays escaped in all four views", async () => {
  const epk = await executeEpkKitPipeline({ ...SPARSE_ARTIST, artistName: `<script>alert(1)</script>"x` });
  assert.doesNotMatch(epk.htmlOutput, /<script>alert/);
  assert.equal((epk.htmlOutput.match(/<script>/g) || []).length, 1);
});

test("single-view templates still emit the brief and CSV", async () => {
  const epk = await executeEpkKitPipeline(FULL_ARTIST, "booking");
  assert.equal(epk.templateType, "booking");
  assert.equal(epk.kit, undefined);
  assert.ok(epk.briefMarkdown?.includes("## 7. Sources"));
  assert.equal(epk.fileNames?.pdf, "nova-reyes_epk_booking.pdf");
});

test("a multi-paragraph bio keeps its paragraph breaks and is not padded with extra lines", async () => {
  const draft = "Solis is an R&B singer from Atlanta.\n\nShe released her first single in 2023.\n\nShe is writing her debut EP.";
  const epk = await executeEpkBuilderPipeline({ ...SPARSE_ARTIST, draftBio: draft }, "general");
  assert.equal(epk.inputs.draftBio, draft);
  assert.equal((epk.htmlOutput.match(/<p>Solis is an R&amp;B|<p>She released|<p>She is writing/g) || []).length, 3, "three bio paragraphs");
  assert.equal(epk.bios.longBio, draft, "long bio is the artist's own text when no influences were given");
});

test("kit: each audience view leads with its own content", async () => {
  const html = (await executeEpkKitPipeline(FULL_ARTIST)).htmlOutput;
  const view = (id: string) => html.slice(html.indexOf(`<div class="view" id="${id}"`));
  assert.match(view("booking").split('<div class="view" id="media"')[0], /Booking at a glance/);
  assert.match(view("media").split('<div class="view" id="brand"')[0], /Copy-ready bios/);
  assert.match(view("media").split('<div class="view" id="brand"')[0], /Press inquiries/);
  assert.match(view("brand"), /Brand fit/);
  assert.match(view("brand"), /Partner with <\/?[a-z]*>?Nova Reyes|Partner with Nova Reyes/);
  assert.doesNotMatch(view("general").split('<div class="view" id="booking"')[0], /Booking at a glance|Copy-ready bios|Brand fit/);
});

test("booking hero has one audience CTA, not a duplicated button row", async () => {
 const epk=await executeEpkBuilderPipeline(SPARSE_ARTIST,"booking");
 assert.equal((epk.htmlOutput.split('<header class="hero')[1].split("</header>")[0].match(/href="#book"/g)||[]).length,1);
});

test("Pat Dia quality floor: catalog tie-back bio, fact sheet strip and booking asks, all from intake", async () => {
  const raw = {
    artistName: "Pat Dia", legalName: "Patrick Diamitani", genreMain: "Hip-Hop / Lo-Fi", genreAdditional: "Alternative",
    artistType: ["Producer", "Songwriter"], currentCity: "Chicago", yearStarted: "2017", labelName: "Delaly Records",
    musicTheme: "Moody instrumentals that grow into full songs.", emailAddress: "booking@example.com",
    artistIdentity: "An artist who builds the record from the beat up.",
    draftBio: "Pat Dia is the stage name of Patrick Diamitani, a Chicago producer and songwriter.",
    spotifyLink: "https://open.spotify.com/artist/x", appleMusicLink: "https://music.apple.com/us/artist/x/1", soundcloudLink: "https://soundcloud.com/x",
    heroImageUrl: "https://img.example.com/hero.jpg", bioImageUrl: "https://img.example.com/bio.jpg",
    releases: [
      { title: "Go West Young Man", type: "Single", date: "2024-03-30", url: "https://www.youtube.com/watch?v=x", coverUrl: "https://img.example.com/gw.jpg" },
      { title: "Too Original", type: "Album", year: "2020", trackCount: 10 },
      { title: "Into the Night", type: "Single", year: "2023" },
    ],
  };
  const epk = await executeEpkBuilderPipeline(normalizeEpkInputs(raw), "general");
  const html = epk.htmlOutput;
  assert.match(epk.bios.longBio ?? "", /Since 2017 the catalog has grown to 3 releases, available on Spotify, Apple Music and SoundCloud\. The approach holds across all of it: moody instrumentals that grow into full songs\./);
  assert.match(html, /id="facts"/);
  assert.match(html, /class="facts__mono" aria-hidden="true">PD</);
  assert.match(html, /<dt>Legal name<\/dt><dd>Patrick Diamitani<\/dd>/);
  assert.match(html, /<dt>Latest release<\/dt><dd>Go West Young Man \(2024\)<\/dd>/);
  assert.match(html, /class="booking__asks"[\s\S]*Live shows[\s\S]*Production[\s\S]*Features[\s\S]*Press &amp; brands/);
  // stats come from the catalog
  assert.match(html, /<b class="stat__value">3<\/b><span class="stat__label">Releases<\/span>/);
  assert.match(html, /Tracks on &quot;Too Original&quot;|Tracks on "Too Original"/);
  assert.equal(epk.qa?.passed, true, JSON.stringify(epk.qa?.errors));
  // tie-back never repeats a theme already in the draft, and never invents numbers
  const again = await executeEpkBuilderPipeline(normalizeEpkInputs({ ...raw, draftBio: "Moody instrumentals that grow into full songs, across 3 releases." }), "general");
  assert.doesNotMatch(again.bios.longBio ?? "", /catalog has grown|approach holds/);
});

test("heavy kits (press, shows, rider) skip the fact sheet strip so the PDF stays within 3 pages", async () => {
  const epk = await executeEpkBuilderPipeline(FULL_ARTIST, "general");
  assert.doesNotMatch(epk.htmlOutput, /id="facts"/);
  assert.match(epk.htmlOutput, /class="booking__asks"/);
  const booking = await executeEpkBuilderPipeline(FULL_ARTIST, "booking");
  assert.doesNotMatch(booking.htmlOutput, /class="booking__asks"/);
});
