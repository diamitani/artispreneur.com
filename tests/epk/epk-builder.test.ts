import test from "node:test";
import assert from "node:assert/strict";
import {
  EPK_TEMPLATES,
  executeEpkBuilderPipeline,
  missingRequiredFields,
  normalizeEpkInputs,
  type EpkSubmissionInputs,
} from "../../lib/epk/epk-builder-engine";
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
  assert.equal(dark.designSystem.accentColor, "#FFC61A");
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
