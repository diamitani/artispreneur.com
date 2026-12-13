import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { INTEGRATIONS, PUBLIC_MCP_TOOLS } from "../lib/integrations";
import { PRESS_ARTICLES, PRESS_BOILERPLATE, getPressArticle, pressArticlesByDate } from "../lib/press/articles";
import { LATEST_BRIEF, briefReleaseHref } from "../lib/press/brief";
import { PRESS_POSITIONING, PRESS_RELEASE_SLUG } from "../lib/press/facts";
import { DIRECTORY_TOTAL_LABEL } from "../lib/directory-stats";
import { CONTRACT_COUNT } from "../lib/contracts/library";
import { PROMPT_COUNT } from "../lib/prompts";
import { getCourses } from "../lib/content";
import { getSkillCategories } from "../lib/skills/catalog";
import {
  ALL_ACCESS_MONTHLY_PRICE_CENTS,
  MARKETPLACE_SKILL_COUNT,
  PRO_MONTHLY_PRICE_CENTS,
  formatPriceCents,
} from "../lib/products";
import { pressSitemapEntries } from "../lib/seo/sitemaps";
import { RESERVED_SLUGS } from "../lib/vanity";

// Press + integrations honesty: Claude (2026-11-10) and ChatGPT (2026-11-12)
// are the live directory listings. The Grok Bot/Cursor marketplace is in
// review and must read "Coming soon" everywhere until the platform approves it.

test("Claude and ChatGPT are marked live; in-review platforms say coming soon", () => {
  const live = INTEGRATIONS.filter((i) => i.status === "live").map((i) => i.id);
  assert.deepEqual(live, ["claude", "chatgpt"]);
  for (const id of ["claude", "chatgpt"]) {
    const i = INTEGRATIONS.find((x) => x.id === id);
    assert.ok(i?.href, `${id} links to its live listing`);
  }
  for (const id of ["grok-bot-cursor"]) {
    const i = INTEGRATIONS.find((x) => x.id === id);
    assert.ok(i, `${id} listed`);
    assert.equal(i.status, "in-review");
    assert.equal(i.statusLabel, "Coming soon");
    assert.doesNotMatch(i.body, /\bavailable\b|\blive\b|\blisted\b/i);
  }
});

test("public MCP tool list matches the ten live tools", () => {
  assert.deepEqual(
    PUBLIC_MCP_TOOLS.map((t) => t.name).sort(),
    [
      "check_release_readiness", "find_skills", "get_desk_prompt", "get_epk_outline",
      "get_pricing", "get_skill", "list_desks", "list_skills", "plan_release", "royalty_projection_calculator",
    ],
  );
});

test("press articles are well formed and dated", () => {
  assert.ok(PRESS_ARTICLES.length >= 2);
  const slugs = new Set(PRESS_ARTICLES.map((a) => a.slug));
  assert.equal(slugs.size, PRESS_ARTICLES.length, "unique slugs");
  for (const a of PRESS_ARTICLES) {
    assert.match(a.slug, /^[a-z0-9-]+$/);
    assert.match(a.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(a.description.length <= 200, `${a.slug} description length`);
    assert.ok(a.blocks.length > 0);
    assert.equal(getPressArticle(a.slug), a);
  }
  const dates = pressArticlesByDate().map((a) => a.date);
  assert.deepEqual(dates, [...dates].sort().reverse());
});

test("articles never call in-review platforms available", () => {
  for (const a of PRESS_ARTICLES) {
    const text = [a.title, a.description, a.summary, ...a.blocks.flatMap((b) => ("items" in b ? b.items : [b.text, "attribution" in b ? b.attribution : ""]))].join("\n");
    for (const sentence of text.split(/(?<=[.!?])\s+/)) {
      if (/Grok Bot/.test(sentence) && /\b(available|now live|is live|listed)\b/i.test(sentence)) {
        assert.fail(`${a.slug}: overstated status: ${sentence}`);
      }
    }
  }
});

function articleText(slug: string): string {
  const article = getPressArticle(slug);
  assert.ok(article, slug);
  return [
    article.title,
    article.description,
    article.summary,
    ...article.blocks.flatMap((b) => ("items" in b ? b.items : [b.text])),
  ].join("\n");
}

test("December 12 2026 release is the newest press article and uses sourced facts", () => {
  const newest = pressArticlesByDate()[0];
  assert.equal(newest.slug, PRESS_RELEASE_SLUG);
  assert.equal(newest.date, "2026-12-12");
  assert.equal(newest.kind, "Announcement");
  assert.ok(newest.description.length <= 160, `description length ${newest.description.length}`);
  const words = newest.summary.trim().split(/\s+/);
  assert.ok(words.length >= 40 && words.length <= 60, `summary words ${words.length}`);
  const text = articleText(PRESS_RELEASE_SLUG);
  assert.match(text, new RegExp(PRESS_POSITIONING, "i"));
  assert.match(PRESS_BOILERPLATE, /premier business platform for musicians/);
  for (const fact of [
    DIRECTORY_TOTAL_LABEL,
    String(PROMPT_COUNT),
    String(CONTRACT_COUNT),
    String(getCourses().length),
    String(MARKETPLACE_SKILL_COUNT),
    String(getSkillCategories().length),
    formatPriceCents(ALL_ACCESS_MONTHLY_PRICE_CENTS),
    formatPriceCents(PRO_MONTHLY_PRICE_CENTS),
  ]) {
    assert.ok(text.includes(fact), `release includes ${fact}`);
  }
});

test("The Artispreneur Brief carries the release and is in the press sitemap", () => {
  assert.equal(LATEST_BRIEF.date, "2026-12-12");
  assert.equal(LATEST_BRIEF.pressReleaseSlug, PRESS_RELEASE_SLUG);
  assert.equal(briefReleaseHref(), `/press/${PRESS_RELEASE_SLUG}`);
  assert.match(LATEST_BRIEF.description, /premier business platform for musicians/);
  assert.ok(LATEST_BRIEF.description.length <= 200);
  const briefText = [LATEST_BRIEF.title, LATEST_BRIEF.summary, ...LATEST_BRIEF.blocks.flatMap((b) => ("items" in b ? b.items : [b.text]))].join("\n");
  assert.match(briefText, /premier business platform for musicians/);
  assert.ok(briefText.includes(DIRECTORY_TOTAL_LABEL));
  const urls = pressSitemapEntries().map((e) => e.url);
  assert.ok(urls.some((u) => u.endsWith(LATEST_BRIEF.path)));
  const index = readFileSync(new URL("../app/(marketing)/press/page.tsx", import.meta.url), "utf8");
  const issue = readFileSync(new URL("../app/(marketing)/press/newsletter/page.tsx", import.meta.url), "utf8");
  const articlePage = readFileSync(new URL("../app/(marketing)/press/[slug]/page.tsx", import.meta.url), "utf8");
  assert.match(index, /id="newsletter"/);
  assert.match(index, /LATEST_BRIEF/);
  assert.match(issue, /pageMetadata\(/);
  assert.match(issue, /\["NewsArticle", "Article"\]/);
  assert.match(articlePage, /\["NewsArticle", "Article"\]/);
  assert.match(articlePage, /path: `\/press\/\$\{article\.slug\}`/);
});

test("press is routed, reserved from vanity slugs and in the sitemap", () => {
  assert.ok(RESERVED_SLUGS.has("press"));
  const urls = pressSitemapEntries().map((e) => e.url);
  assert.ok(urls.some((u) => u.endsWith("/press")));
  for (const a of PRESS_ARTICLES) assert.ok(urls.some((u) => u.endsWith(`/press/${a.slug}`)));
  const header = readFileSync(new URL("../components/marketing/SiteHeader.tsx", import.meta.url), "utf8");
  const footer = readFileSync(new URL("../components/marketing/SiteFooter.tsx", import.meta.url), "utf8");
  assert.match(header, /href: "\/press"/);
  assert.match(footer, /href: "\/press"/);
});
