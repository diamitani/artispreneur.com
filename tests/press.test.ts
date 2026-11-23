import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { INTEGRATIONS, PUBLIC_MCP_TOOLS } from "../lib/integrations";
import { PRESS_ARTICLES, getPressArticle, pressArticlesByDate } from "../lib/press/articles";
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
    const text = [a.title, a.description, a.summary, ...a.blocks.flatMap((b) => ("items" in b ? b.items : [b.text]))].join("\n");
    for (const sentence of text.split(/(?<=[.!?])\s+/)) {
      if (/Grok Bot/.test(sentence) && /\b(available|now live|is live|listed)\b/i.test(sentence)) {
        assert.fail(`${a.slug}: overstated status: ${sentence}`);
      }
    }
  }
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
