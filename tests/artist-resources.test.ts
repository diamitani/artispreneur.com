import test from "node:test";
import assert from "node:assert/strict";
import {
  ACCESS_LABEL,
  ARTIST_RESOURCES,
  FEATURED_FREE_IDS,
  FREE_RESOURCES,
  RESOURCE_CATEGORIES,
  isFreeResource,
  resourceHost,
} from "../lib/artist-resources";
import { APP_HOME, HIDDEN_FROM_MENU, IA_SECTIONS, PRIMARY_SECTIONS, sectionForPath } from "../lib/ia";

test("every resource has a unique id and a unique https URL host+path", () => {
  const ids = new Set<string>();
  const urls = new Set<string>();
  for (const r of ARTIST_RESOURCES) {
    assert.ok(!ids.has(r.id), `duplicate id ${r.id}`);
    ids.add(r.id);
    assert.match(r.url, /^https:\/\//, `${r.name} must use https`);
    const key = new URL(r.url).hostname.replace(/^www\./, "") + new URL(r.url).pathname.replace(/\/$/, "");
    assert.ok(!urls.has(key), `duplicate url ${key}`);
    urls.add(key);
    assert.ok(r.blurb.length > 10, `${r.name} needs a blurb`);
  }
});

test("categories and access levels are valid", () => {
  const cats = new Set(RESOURCE_CATEGORIES.map((c) => c.id));
  for (const r of ARTIST_RESOURCES) {
    assert.ok(cats.has(r.category), `${r.name}: unknown category ${r.category}`);
    assert.ok(r.access in ACCESS_LABEL, `${r.name}: unknown access ${r.access}`);
  }
  for (const c of RESOURCE_CATEGORIES) {
    assert.ok(ARTIST_RESOURCES.some((r) => r.category === c.id), `empty category ${c.id}`);
  }
});

test("anything labelled free explains why", () => {
  for (const r of FREE_RESOURCES) {
    assert.ok(r.note && r.note.length > 3, `${r.name} is marked ${r.access} but has no note`);
  }
  assert.ok(FREE_RESOURCES.every(isFreeResource));
  assert.ok(FREE_RESOURCES.length >= 20);
});

test("domains that failed verification stay out", () => {
  const dead = [
    "businesssideofmusic.com",
    "pledgemusic.com",
    "fanfunded.com",
    "soundadviceinc.com",
    "blend.io",
    "brownpapertickets.com",
    "teespring.com",
    "eventful.com",
    "nextbigsound.com",
    "synctank.com",
    "thedottedline.io",
    "musicentrepreneurclub.com",
    "findmysong.com",
    "melboss.com",
    "splitsheet.com",
  ];
  const hosts = ARTIST_RESOURCES.map((r) => resourceHost(r.url));
  for (const d of dead) assert.ok(!hosts.includes(d), `${d} failed verification and must not be listed`);
});

test("featured free picks exist and are free", () => {
  for (const id of FEATURED_FREE_IDS) {
    const r = ARTIST_RESOURCES.find((x) => x.id === id);
    assert.ok(r, `featured id ${id} missing`);
    assert.ok(isFreeResource(r), `${id} is featured but not free`);
  }
});

test("Directory lives in the Database section of the side dash", () => {
  const db = IA_SECTIONS.find((s) => s.id === "database");
  assert.ok(db, "database section missing");
  assert.ok(db.links.some((l) => l.href === "/app/shop/directory"));
  assert.ok(db.links.some((l) => l.href === "/app/shop/directory/resources"));
  assert.equal(sectionForPath("/app/shop/directory"), "database");
  assert.equal(sectionForPath("/app/shop/directory/resources"), "database");
  assert.equal(sectionForPath("/app/shop/directory/abc-123"), "database");
  // The rest of the shop (tools, services) belongs to Agents & MCP.
  assert.equal(sectionForPath("/app/shop"), "agents");
  assert.equal(sectionForPath("/app/shop/services"), "agents");
  assert.ok(!IA_SECTIONS.find((s) => s.id === "agents")!.links.some((l) => l.href.includes("directory")));
});

test("IA v4: six dashboard sections, Overview first", () => {
  assert.deepEqual(
    IA_SECTIONS.map((s) => s.label),
    ["Overview", "Database", "CMS", "Parse Sandbox", "Agents & MCP", "Settings & Billing"],
  );
  assert.equal(IA_SECTIONS[0].href, APP_HOME);
  assert.ok(!PRIMARY_SECTIONS.some((s) => s.id === "settings"), "Settings sits at the foot of the rail");
  assert.equal(sectionForPath("/app/home"), "overview");
  assert.equal(sectionForPath("/app/catalog/upload"), "database");
  assert.equal(sectionForPath("/app/vault/contracts/new"), "cms");
  assert.equal(sectionForPath("/app/epk"), "cms");
  assert.equal(sectionForPath("/app/parse"), "parse");
  assert.equal(sectionForPath("/app/settings/keys"), "settings");
  // The full-screen chat is still a route, owned by Agents & MCP.
  assert.equal(sectionForPath("/app"), "agents");
});

test("IA v4: desks, Worth, Label OS and the storefront are not in any menu", () => {
  const hrefs = IA_SECTIONS.flatMap((s) => [s.href, ...s.links.map((l) => l.href)]);
  for (const hidden of HIDDEN_FROM_MENU) {
    assert.ok(!hrefs.some((h) => h === hidden || h.startsWith(`${hidden}/`)), `${hidden} must not be in the menu`);
  }
  // Artie is a drawer now, not a menu destination.
  assert.ok(!hrefs.includes("/app"), "the chat route is not a menu item");
  // Hidden desk routes still highlight Agents & MCP when deep-linked.
  assert.equal(sectionForPath("/app/desks/abc-123"), "agents");
});
