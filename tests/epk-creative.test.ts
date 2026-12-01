import test from "node:test";
import assert from "node:assert/strict";
import { DESIGN_FAMILIES, normalizeCreativeBrief, selectArtDirection } from "../lib/epk/creative/direction";
import { executeEpkKitPipeline } from "../lib/epk/epk-kit";
import { normalizeEpkInputs } from "../lib/epk/epk-builder-engine";
import { fitEpkLayout } from "../lib/epk/creative/layout-qa";
import { FULL_ARTIST } from "./epk/fixtures";
import type { Page } from "playwright-core";

test("brief selection honors explicit direction and uses mood/focus, not invented genre stereotypes", () => {
  const base = normalizeEpkInputs(FULL_ARTIST);
  assert.equal(selectArtDirection(base).family, "gold-editorial");
  for (const family of DESIGN_FAMILIES) assert.equal(selectArtDirection({ ...base, creativeBrief: { family, mood: "electric" } }).family, family);
  assert.equal(selectArtDirection({ ...base, creativeBrief: { family: "auto", mood: "intimate" } }).family, "paper-gallery");
  assert.equal(selectArtDirection({ ...base, creativeBrief: { focus: "live" } }).family, "signal-poster");
  assert.equal(normalizeCreativeBrief({ family: "<script>" })?.family, "auto");
  assert.equal(normalizeCreativeBrief({ notes: "a".repeat(999) })?.notes?.length, 700);
});
test("all three families preserve facts, scores, contacts and four audience views with distinct hero structures", async () => {
  let reference: Awaited<ReturnType<typeof executeEpkKitPipeline>> | undefined;
  for (const family of DESIGN_FAMILIES) {
    const pkg = await executeEpkKitPipeline({ ...normalizeEpkInputs(FULL_ARTIST), creativeBrief: { family, notes: '<script>alert("not code")</script>' } }, "kit");
    assert.equal(pkg.creativeDirection?.family, family);
    assert.equal(pkg.creativeDirection?.review, "visual_review_required");
    assert.equal(pkg.creativeDirection?.revisionLimit, 2);
    for (const view of ["general", "booking", "media", "brand"]) assert.ok(pkg.htmlOutput.includes(`id="${view}"`));
    assert.ok(pkg.htmlOutput.includes("mailto:"));
    assert.doesNotMatch(pkg.htmlOutput, /alert\("not code"\)/);
    if (reference) {
      assert.deepEqual(pkg.discography, reference.discography);
      assert.deepEqual(pkg.engagement, reference.engagement);
      assert.deepEqual(pkg.bios, reference.bios);
      assert.equal(pkg.inputs.emailAddress, reference.inputs.emailAddress);
      assert.notEqual(pkg.htmlOutput, reference.htmlOutput);
    } else reference = pkg;
    if (family === "paper-gallery") assert.ok(pkg.htmlOutput.includes('class="gallery-portrait"'));
    if (family === "signal-poster") assert.ok(pkg.htmlOutput.includes('class="poster-stage"'));
    if (family === "midnight-editorial") assert.ok(pkg.htmlOutput.includes('class="hero__mark"'));
    if (family === "gold-editorial") {
      assert.match(pkg.htmlOutput, /#C9A24B/i);
      // Every supplied photo lands in the gallery grid, not just the hero and bio slots.
      assert.ok(pkg.htmlOutput.includes(">Gallery</h2>"));
      assert.ok(pkg.htmlOutput.includes("gallery__img--lead"));
      assert.ok(pkg.htmlOutput.includes("nova-hero.jpg"));
      assert.ok(pkg.htmlOutput.includes("nova-bio.jpg"));
      // Discography rows carry full release dates, not just years.
      assert.ok(pkg.htmlOutput.includes("Dec 25, 2020"));
    }
    assert.equal(pkg.htmlOutput, pkg.pdfPrintableHtml);
  }
});
test("sparse and long names render without invented releases, images or press", async () => {
  for (const family of DESIGN_FAMILIES) {
    const pkg = await executeEpkKitPipeline(normalizeEpkInputs({ artistName: "Avery Long Artist Name With Several Words", genreMain: "Folk", emailAddress: "artist@example.com", artistType: ["Songwriter"], creativeBrief: { family } }), "general");
    assert.equal(pkg.discography.length, 0);
    assert.equal(pkg.inputs.releases?.length || 0, 0);
    assert.ok(pkg.htmlOutput.includes("Avery Long Artist Name"));
    assert.doesNotMatch(pkg.htmlOutput, /class="card__img"|class="hero__img"|class="quote__text"/);
  }
});
test("layout QA runs at most two fit revisions and never claims visual approval", async () => {
  let checks = 0, writes = 0;
  const page = { evaluate: async () => ++checks < 3 ? 1 : 0, addStyleTag: async () => { writes++; } } as unknown as Page;
  assert.deepEqual(await fitEpkLayout(page), { checks: 3, revisions: 2, status: "passed", visualReview: "required" });
  assert.equal(writes, 2);
  checks = 0; writes = 0;
  const fail = { evaluate: async () => { checks++; return 1; }, addStyleTag: async () => { writes++; } } as unknown as Page;
  await assert.rejects(fitEpkLayout(fail), /two fit revisions/);
  assert.equal(checks, 3); assert.equal(writes, 2);
});
