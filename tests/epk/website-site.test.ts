import test from "node:test";
import assert from "node:assert/strict";
import { executeEpkBuilderPipeline } from "../../lib/epk/epk-builder-engine";
import { isValidSiteSlug, sanitizeWebsiteHtml, slugifyArtistSite } from "../../lib/epk/publish";
import { FULL_ARTIST, SPARSE_ARTIST } from "./fixtures";

const PLACEHOLDER = /\{\{[^}]+\}\}|__[A-Z]+__|\[CONFIRM/;

test("website template renders an artist one-pager with no placeholders", async () => {
  const epk = await executeEpkBuilderPipeline(FULL_ARTIST, "website");
  const html = epk.htmlOutput;
  assert.equal(epk.qa?.passed, true, JSON.stringify(epk.qa?.errors));
  assert.doesNotMatch(html, PLACEHOLDER);
  assert.match(html, /Nova <em>Reyes<\/em>/);
  for (const id of ["about", "gallery", "music", "listen"]) {
    assert.match(html, new RegExp(`id="${id}"`), `missing section #${id}`);
  }
  // booking-style audience copy for a public site
  assert.match(html, /Booking/);
  assert.match(html, /mailto:booking@novareyes\.example\?subject=/);
  // the template label is on the page
  assert.match(html, /Artist Website/);
});

test("website template still passes QA for a sparse artist", async () => {
  const epk = await executeEpkBuilderPipeline(SPARSE_ARTIST, "website");
  assert.equal(epk.qa?.passed, true);
  assert.doesNotMatch(epk.htmlOutput, PLACEHOLDER);
  assert.doesNotMatch(epk.htmlOutput, /<img/, "no broken images without photos");
});

test("slugifyArtistSite makes URL-safe slugs", () => {
  assert.equal(slugifyArtistSite("Nova Reyes"), "nova-reyes");
  assert.equal(slugifyArtistSite("  DJ André!  "), "dj-andre");
  assert.equal(slugifyArtistSite("!!!"), "artist");
  assert.ok(slugifyArtistSite("X".repeat(120)).length <= 60);
});

test("isValidSiteSlug accepts only safe slugs", () => {
  assert.equal(isValidSiteSlug("nova-reyes"), true);
  assert.equal(isValidSiteSlug("nova"), true);
  assert.equal(isValidSiteSlug("a"), false, "single char too short");
  assert.equal(isValidSiteSlug("-nova"), false);
  assert.equal(isValidSiteSlug("Nova Reyes"), false);
  assert.equal(isValidSiteSlug("nova_reyes"), false);
  assert.equal(isValidSiteSlug("x".repeat(61)), false);
});

test("sanitizeWebsiteHtml strips active content", () => {
  const dirty = [
    `<div onclick="steal()">hi</div>`,
    `<script>alert(1)</script>`,
    `<script src="https://evil.example/x.js"></script>`,
    `<a href="javascript:alert(1)">x</a>`,
    `<a href="http://insecure.example">y</a>`,
    `<iframe src="https://evil.example"></iframe>`,
    `<img src="https://ok.example/p.jpg" onerror="boom()">`,
    `<a href="https://ok.example" target="_blank">ok</a>`,
    `<a href="#music">nav</a>`,
    `<a href="mailto:booking@example.com">book</a>`,
  ].join("\n");
  const clean = sanitizeWebsiteHtml(dirty);
  assert.doesNotMatch(clean, /<script/i);
  assert.doesNotMatch(clean, /onclick\s*=/i);
  assert.doesNotMatch(clean, /onerror\s*=/i);
  assert.doesNotMatch(clean, /javascript:/i);
  assert.doesNotMatch(clean, /<iframe/i);
  assert.doesNotMatch(clean, /http:\/\/insecure\.example/);
  assert.match(clean, /href="https:\/\/ok\.example"/, "https links survive");
  assert.match(clean, /href="#music"/, "anchors survive");
  assert.match(clean, /href="mailto:booking@example\.com"/, "mailto survives");
  assert.match(clean, /src="https:\/\/ok\.example\/p\.jpg"/, "https images survive");
});

test("engine htmlOutput survives the publish sanitizer intact enough to serve", async () => {
  const epk = await executeEpkBuilderPipeline(FULL_ARTIST, "website");
  const served = sanitizeWebsiteHtml(epk.htmlOutput);
  assert.doesNotMatch(served, PLACEHOLDER);
  assert.doesNotMatch(served, /<script/i);
  assert.doesNotMatch(served, /\son[a-z]+\s*=/i);
  assert.match(served, /Nova <em>Reyes<\/em>/);
  assert.match(served, /id="music"/);
});
