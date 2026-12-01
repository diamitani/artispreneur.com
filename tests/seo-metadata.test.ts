import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DEFAULT_OG_IMAGE, ROOT_METADATA, SITE_URL, pageMetadata } from "../lib/seo/site";
import { SectionHeading } from "../components/marketing/SectionHeading";

(globalThis as unknown as { React: typeof React }).React = React;

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = readFileSync(filePath);
  const sig = "89504e470d0a1a0a";
  assert.equal(buf.subarray(0, 8).toString("hex"), sig, "must be a valid PNG");
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

test("public/og-default.png exists and is 1200x630", () => {
  const ogPath = path.join(process.cwd(), "public", "og-default.png");
  assert.ok(existsSync(ogPath), "public/og-default.png must exist");
  assert.deepEqual(readPngDimensions(ogPath), { width: 1200, height: 630 });
});

test("root layout exports ROOT_METADATA with metadataBase, openGraph.images, and twitter summary_large_image", () => {
  const layoutSrc = readFileSync(path.join(process.cwd(), "app", "layout.tsx"), "utf8");
  assert.match(layoutSrc, /export const metadata:\s*Metadata\s*=\s*ROOT_METADATA/);
  assert.equal(ROOT_METADATA.metadataBase?.toString(), `${SITE_URL}/`);
  const og = ROOT_METADATA.openGraph as { images?: Array<{ url: string }> } | undefined;
  assert.ok(og?.images?.length, "layout openGraph.images must be configured");
  assert.equal(og.images[0]?.url, DEFAULT_OG_IMAGE.url);

  const tw = ROOT_METADATA.twitter as { card?: string; images?: string[] } | undefined;
  assert.equal(tw?.card, "summary_large_image");
  assert.ok(tw?.images?.includes(DEFAULT_OG_IMAGE.url));
});

test("pageMetadata sets canonical, openGraph.images, and twitter.images", () => {
  const meta = pageMetadata({
    title: "Pricing",
    description: "Plans",
    path: "/pricing",
  });
  assert.equal(meta.alternates?.canonical, `${SITE_URL}/pricing`);
  const og = meta.openGraph as { url?: string; images?: Array<{ url: string }> } | undefined;
  assert.equal(og?.url, `${SITE_URL}/pricing`);
  assert.equal(og?.images?.[0]?.url, DEFAULT_OG_IMAGE.url);
  const tw = meta.twitter as { card?: string; images?: string[] } | undefined;
  assert.equal(tw?.card, "summary_large_image");
  assert.ok(tw?.images?.includes(DEFAULT_OG_IMAGE.url));
});

test("every non-redirect static sitemap page defines canonical metadata", () => {
  const sitemapSrc = readFileSync(path.join(process.cwd(), "app", "sitemap.ts"), "utf8");
  const staticMatch = sitemapSrc.match(/const staticRoutes = \[([\s\S]*?)\]\.map/);
  assert.ok(staticMatch, "staticRoutes array must exist in app/sitemap.ts");
  const paths = Array.from(staticMatch[1].matchAll(/"([^"]*)"/g)).map((m) => m[1]);
  assert.ok(paths.includes("") && paths.includes("/pricing") && paths.includes("/start"));

  for (const route of paths) {
    const rel = route === "" ? "app/(marketing)/page.tsx" : `app/(marketing)${route}/page.tsx`;
    const full = path.join(process.cwd(), rel);
    assert.ok(existsSync(full), `Expected page file for sitemap route "${route}": ${rel}`);
    const src = readFileSync(full, "utf8");
    if (/\b(?:permanentRedirect|redirect)\(/.test(src)) continue;
    const hasCanonical = /\bpageMetadata\(/.test(src) || /alternates\s*:\s*\{[^}]*canonical/.test(src);
    assert.ok(hasCanonical, `${rel} is in sitemap.ts and must declare canonical metadata`);
  }
});

test("SectionHeading supports as='h1' and all 8 audited pages render a single h1 headline", () => {
  const h2Html = renderToStaticMarkup(
    React.createElement(SectionHeading, { title: "Subheading" }),
  );
  assert.match(h2Html, /^<div[\s\S]*<h2[^>]*>Subheading<\/h2>/);

  const h1Html = renderToStaticMarkup(
    React.createElement(SectionHeading, { as: "h1", title: "Page Headline" }),
  );
  assert.match(h1Html, /^<div[\s\S]*<h1[^>]*>Page Headline<\/h1>/);

  const eightPages = [
    "app/(marketing)/start/page.tsx",
    "app/(marketing)/free/page.tsx",
    "app/(marketing)/first-session/page.tsx",
    "app/(marketing)/official/page.tsx",
    "app/(marketing)/label/page.tsx",
    "app/(marketing)/royalty-check/page.tsx",
    "app/(marketing)/label/entity/page.tsx",
    "app/(marketing)/academy/ebooks/page.tsx",
  ];
  for (const rel of eightPages) {
    const src = readFileSync(path.join(process.cwd(), rel), "utf8");
    assert.match(src, /<SectionHeading[\s\S]*?\bas="h1"/, `${rel} must pass as="h1" to SectionHeading`);
    assert.equal((src.match(/<h1\b/g) ?? []).length, 0, `${rel} should not render a second raw <h1>`);
  }
});
