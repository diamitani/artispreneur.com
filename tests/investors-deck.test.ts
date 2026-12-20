import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  ARR_TRAJECTORY,
  ARTIST_EMAIL_LIST,
  CHANNEL_ROWS,
  fundsTotal,
  INFLUENCER_BARS,
  INVESTOR_EMAIL,
  INVESTOR_SLIDES,
  KICKSTARTER_ALLOCATION,
  RAISE_AMOUNT,
  RAISE_LABEL,
  USE_OF_FUNDS,
} from "../lib/investors/deck";
import { DIRECTORY_TOTAL_LABEL } from "../lib/directory-stats";
import { ALL_ACCESS_PRICE_CENTS, PRO_PRICE_CENTS } from "../lib/products";

test("investor deck has 12 slides in pitch-deck order", () => {
  assert.equal(INVESTOR_SLIDES.length, 12);
  assert.deepEqual(
    INVESTOR_SLIDES.map((slide) => slide.number),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  );
  assert.equal(INVESTOR_SLIDES[0].id, "cover");
  assert.equal(INVESTOR_SLIDES[6].id, "economics");
  assert.equal(INVESTOR_SLIDES[8].id, "funds");
  assert.equal(INVESTOR_SLIDES[9].id, "trajectory");
  assert.equal(INVESTOR_SLIDES[11].id, "ask");
});

test("raise, pricing, and directory facts match the December 2026 deck and catalog", () => {
  assert.equal(RAISE_AMOUNT, 750_000);
  assert.equal(RAISE_LABEL, "$750,000");
  assert.equal(ARTIST_EMAIL_LIST, "10,000");
  assert.equal(DIRECTORY_TOTAL_LABEL, "53,612");
  assert.equal(ALL_ACCESS_PRICE_CENTS, 2000);
  assert.equal(PRO_PRICE_CENTS, 20000);
  assert.equal(INVESTOR_EMAIL, "pat@artispreneur.com");
});

test("use of funds sums to the $750,000 raise with the deck shares", () => {
  assert.equal(fundsTotal(), 750_000);
  assert.deepEqual(
    USE_OF_FUNDS.map((row) => [row.amount, row.shareLabel]),
    [
      [315_000, "42.0%"],
      [195_000, "26.0%"],
      [100_000, "13.3%"],
      [80_000, "10.7%"],
      [60_000, "8.0%"],
    ],
  );
});

test("unit economics and ARR trajectory keep the deck figures", () => {
  assert.equal(CHANNEL_ROWS.length, 5);
  assert.deepEqual(
    INFLUENCER_BARS.map((bar) => bar.value),
    [250, 244, 366, 488],
  );
  assert.deepEqual(
    ARR_TRAJECTORY.map((row) => row.arrLabel),
    ["$180K", "$432K", "$840K", "$1,320K", "$1,800K", "$2,160K"],
  );
});

test("Kickstarter bridge allocation matches the $10k / $25k plan", () => {
  assert.equal(KICKSTARTER_ALLOCATION.length, 4);
  assert.equal(KICKSTARTER_ALLOCATION[0].min, "$1,800");
  assert.equal(KICKSTARTER_ALLOCATION[2].target, "$9,000");
});

test("investors page is public, branded, and labels Target Projections", () => {
  const page = readFileSync(path.join(process.cwd(), "app/(marketing)/investors/page.tsx"), "utf8");
  assert.match(page, /Investor Presentation \(\$750K Pre-Seed\)/);
  assert.match(page, /absoluteTitle:\s*true/);
  assert.match(page, /path:\s*"\/investors"/);
  assert.doesNotMatch(page, /getUser|redirect\("\/login"\)/);

  const slides = readFileSync(path.join(process.cwd(), "components/investors/slides.tsx"), "utf8");
  const charts = readFileSync(path.join(process.cwd(), "components/investors/charts.tsx"), "utf8");
  const deck = readFileSync(path.join(process.cwd(), "components/investors/InvestorsDeck.tsx"), "utf8");
  assert.match(charts, /Target Projections/);
  assert.match(slides, /artispreneur.com/);
  assert.match(slides, /artistepks.com/);
  assert.match(deck, /ArrowRight/);
  assert.match(deck, /Slide Deck/);
  assert.match(deck, /Scroll View/);
  assert.match(deck, /Print \/ PDF/);

  const redirectPage = readFileSync(path.join(process.cwd(), "app/(marketing)/investirs/page.tsx"), "utf8");
  assert.match(redirectPage, /redirect\("\/investors"\)/);

  const config = readFileSync(path.join(process.cwd(), "next.config.mjs"), "utf8");
  assert.match(config, /source: "\/investirs", destination: "\/investors"/);
});

test("investor copy does not invent off-deck traction figures", () => {
  const files = [
    "lib/investors/deck.ts",
    "components/investors/slides.tsx",
    "components/investors/charts.tsx",
    "app/(marketing)/investors/page.tsx",
  ];
  for (const rel of files) {
    const src = readFileSync(path.join(process.cwd(), rel), "utf8");
    assert.doesNotMatch(src, /510 visitors|\+177%|\$16,000,000|\$16M pipeline/i, rel);
  }
});
