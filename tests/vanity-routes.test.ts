import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { RESERVED_SLUGS, isVanitySlug, vanityTargetForPath } from "../lib/vanity";

// Vanity profile URLs (Patrick, 2026-10-23): /@<slug> and /<slug> resolve
// to /artists/<slug>; real routes are never shadowed; a miss 404s in the
// profile page itself (it calls notFound()), so the rewrite is the only
// behavior this layer owns.

test("vanity paths rewrite to the profile route", () => {
  assert.equal(vanityTargetForPath("/@pat-dia"), "/artists/pat-dia");
  assert.equal(vanityTargetForPath("/pat-dia"), "/artists/pat-dia");
  assert.equal(vanityTargetForPath("/@some-artist-99"), "/artists/some-artist-99");
  // Case-insensitive handle, canonical lowercase target.
  assert.equal(vanityTargetForPath("/@Pat-Dia"), "/artists/pat-dia");
  // An unknown artist still rewrites; the 404 comes from the page.
  assert.equal(
    vanityTargetForPath("/definitely-not-a-real-artist-xyz"),
    "/artists/definitely-not-a-real-artist-xyz",
  );
});

test("real routes and files are never rewritten", () => {
  for (const p of [
    "/", "/pricing", "/directory", "/login", "/services", "/artists",
    "/artists/pat-dia", "/epk/pat-dia", "/api/health", "/app/home",
    "/free", "/quiz", "/start", "/resources", "/royalty-check",
    "/free-ai-key", "/mission", "/blog", "/news", "/press", "/recover", "/worth",
    "/privacy", "/terms", "/legal/privacy", "/legal/terms",
    "/label-os", "/split-sheets", "/points-and-referrals", "/daily",
    "/investors", "/investirs",
    "/favicon.ico", "/robots.txt", "/sitemap.xml", "/icon.png",
    "/llms.txt", "/_next/static/chunk.js", "/@pricing", "/@login",
    "/@definitely/not-a-path",
  ]) {
    assert.equal(vanityTargetForPath(p), null, `${p} must not rewrite`);
  }
});

test("reserved list covers every real top-level segment in the app tree", () => {
  const segments = new Set<string>();
  const appRoot = new URL("../app/", import.meta.url);
  for (const entry of readdirSync(appRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith("(")) {
      // Route group: its children are the real segments.
      const group = new URL(`../app/${entry.name}/`, import.meta.url);
      for (const child of readdirSync(group, { withFileTypes: true })) {
        if (child.isDirectory()) segments.add(child.name);
      }
    } else {
      segments.add(entry.name);
    }
  }
  for (const seg of Array.from(segments)) {
    // Dotted segments (.well-known, file-like folders) can never be a
    // vanity slug: the slug pattern and the rewrite both reject dots.
    if (seg.includes(".")) continue;
    assert.ok(
      RESERVED_SLUGS.has(seg),
      `top-level route segment "${seg}" is missing from RESERVED_SLUGS in lib/vanity.ts`,
    );
    assert.equal(isVanitySlug(seg), false, `"${seg}" must never be a vanity slug`);
  }
});
