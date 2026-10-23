import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_EARNABLE_POINTS,
  POINT_ACTIONS,
  pointsForActions,
} from "../lib/points";
import { LINK_KEYS } from "../lib/artist-listing-shared";
import { isEpkSlug } from "../lib/epk/public-epks";
import { MUSIC_SUBTYPES } from "../lib/spine/types";
import {
  MODULE_ORDER_BY_SUBTYPE,
  PROFILE_TYPE_REGISTRY,
  buildProfileView,
  completenessForView,
  leadSubtype,
  moduleTitle,
  orderedModuleKeys,
  presentLinks,
  proofFacts,
  snapshotForView,
  type ArtistProfileView,
} from "../components/profile/profile-model";
import { getSeedProfile, seedSlugs } from "../components/profile/showcase-seed";
import { modulesForSubtypes } from "../components/profile/profile-phases";
import type { ArtistListing } from "../lib/artist-listing-shared";

const SHOWCASE = getSeedProfile("patrick-diamitani");

function viewWith(overrides: Partial<ArtistProfileView>): ArtistProfileView {
  assert.ok(SHOWCASE);
  return { ...SHOWCASE, ...overrides };
}

/* ---------------- Showcase record facts ---------------- */

test("showcase seed exists at the canonical slug and carries only sourced facts", () => {
  assert.ok(SHOWCASE, "patrick-diamitani seed must exist");
  // Patrick's vanity handle (2026-10-23 route decision): the seed also
  // answers to pat-dia, his public handle and EPK slug, so /@pat-dia
  // renders this same profile with the handle as its slug.
  assert.deepEqual(seedSlugs(), ["patrick-diamitani", "pat-dia"]);
  const handle = getSeedProfile("pat-dia");
  assert.ok(handle, "pat-dia handle seed must exist");
  assert.equal(handle.slug, "pat-dia");
  assert.equal(handle.name, SHOWCASE.name);
  assert.deepEqual(handle.tracks, SHOWCASE.tracks);
  assert.equal(handle.metrics.length, 0, "no invented stats on the handle profile either");
  assert.equal(SHOWCASE.name, "Patrick Diamitani");
  assert.equal(SHOWCASE.status, "claimed");
  assert.equal(SHOWCASE.links.soundcloud, "https://soundcloud.com/diamitani");
  assert.equal(SHOWCASE.links.youtube, "https://www.youtube.com/@iampatd");
  assert.equal(SHOWCASE.tracks.length, 1);
  assert.equal(SHOWCASE.tracks[0].title, "In The End");
  assert.equal(SHOWCASE.tracks[0].project, "12!30 — A Visual Album");
  assert.match(SHOWCASE.tracks[0].credit ?? "", /Produced and written by Patrick Diamitani/);
  assert.equal(SHOWCASE.metrics.length, 0, "no invented stats on the showcase");
  assert.ok(SHOWCASE.epkSlug && isEpkSlug(SHOWCASE.epkSlug), "EPK slug must be a real public EPK");
});

test("unknown slugs have no seed profile", () => {
  assert.equal(getSeedProfile("no-such-artist"), null);
});

/* ---------------- Data shaping ---------------- */

test("buildProfileView drops unsourced metrics and keeps sourced ones labeled", () => {
  const listing: ArtistListing = {
    id: "x", slug: "x", name: "X", genre: "", city: "", bio: "", imageUrl: "",
    websiteUrl: "", bookingEmail: "", links: {}, status: "claimed", isPublished: true,
  };
  const view = buildProfileView(listing, {
    metrics: [
      { label: "Monthly listeners", value: "10,000", source: "" },
      { label: "Catalog tracks", value: "1", source: "catalog_tracks count" },
      { label: "", value: "5", source: "somewhere" },
    ],
  });
  assert.equal(view.metrics.length, 1);
  assert.equal(view.metrics[0].source, "catalog_tracks count");
});

test("presentLinks follows the canonical LINK_KEYS order", () => {
  assert.ok(SHOWCASE);
  const keys = presentLinks(SHOWCASE).map((l) => l.key);
  const expected = LINK_KEYS.filter((k) => SHOWCASE.links[k]);
  assert.deepEqual(keys, expected);
});

/* ---------------- Completeness maps onto the WS4b table itself ---------------- */

test("completeness uses the WS4b POINT_ACTIONS table, not a redefined copy", () => {
  assert.ok(SHOWCASE);
  const result = completenessForView(SHOWCASE);
  assert.equal(result.possiblePoints, MAX_EARNABLE_POINTS);
  assert.equal(result.totalCount, POINT_ACTIONS.length);
  const tableIds = new Set(POINT_ACTIONS.map((a) => a.id));
  for (const action of [...result.completed, ...result.missing]) {
    assert.ok(tableIds.has(action.id), `action ${action.id} must come from lib/points`);
  }
  assert.equal(result.earnedPoints, pointsForActions(result.completed.map((a) => a.id)));
  assert.equal(result.doneCount + result.missing.length, result.totalCount);
});

test("showcase snapshot completes exactly the actions its real fields satisfy", () => {
  assert.ok(SHOWCASE);
  const snapshot = snapshotForView(SHOWCASE);
  const result = completenessForView(SHOWCASE);
  const done = new Set(result.completed.map((a) => a.id));
  assert.ok(done.has("listing_name"));
  assert.ok(done.has("listing_bio"), "seed bio is 80+ characters of real facts");
  assert.ok(done.has("listing_link_soundcloud"));
  assert.ok(done.has("listing_link_youtube"));
  assert.ok(!done.has("listing_photo"), "no photo in the seed, so no photo points");
  assert.ok(!done.has("listing_booking_email"));
  assert.equal(snapshot.listing?.name, "Patrick Diamitani");
});

/* ---------------- Personalization: registry shaped module order ---------------- */

test("type registry covers every WS9 music subtype and nothing else", () => {
  assert.deepEqual(
    Object.keys(PROFILE_TYPE_REGISTRY).sort(),
    [...MUSIC_SUBTYPES].sort(),
  );
  for (const key of MUSIC_SUBTYPES) {
    assert.deepEqual(MODULE_ORDER_BY_SUBTYPE[key], PROFILE_TYPE_REGISTRY[key].order);
  }
});

test("showcase acceptance fixture: recording artist leads with songs, then EPK", () => {
  assert.ok(SHOWCASE);
  assert.equal(leadSubtype(SHOWCASE), "recording_artist");
  const order = orderedModuleKeys(SHOWCASE);
  assert.deepEqual(order.slice(0, 2), ["music", "epk"]);
  assert.equal(moduleTitle(SHOWCASE, "music"), "Songs and catalog");
});

test("module order resolves by primary subtype for dj, producer, session artist", () => {
  assert.equal(orderedModuleKeys(viewWith({ musicSubtypes: ["dj"] }))[0], "booking");
  assert.equal(orderedModuleKeys(viewWith({ musicSubtypes: ["session_artist"] }))[0], "credits");
  const producer = viewWith({ musicSubtypes: ["producer"] });
  assert.equal(orderedModuleKeys(producer)[0], "music");
  assert.equal(moduleTitle(producer, "music"), "Beats and catalog");
  const fallback = orderedModuleKeys(viewWith({ musicSubtypes: [] }));
  assert.equal(fallback[0], "music");
  assert.equal(new Set(fallback).size, fallback.length, "every module exactly once");
});

/* ---------------- Proof strip: nothing prints without a source ---------------- */

test("proof facts all carry sources and include the track credit and EPK", () => {
  assert.ok(SHOWCASE);
  const facts = proofFacts(SHOWCASE);
  assert.ok(facts.length >= 2);
  assert.ok(facts.length <= 5);
  for (const fact of facts) assert.ok(fact.source.trim(), "fact without a source leaked in");
  assert.ok(facts.some((f) => f.label === "In The End"));
  assert.ok(facts.some((f) => /EPK/.test(f.value)));
});

/* ---------------- P3 stubs ---------------- */

test("subtype modules are typed stubs for music subtypes only", () => {
  const mods = modulesForSubtypes(["recording_artist", "songwriter"]);
  assert.ok(mods.length >= 2);
  for (const mod of mods) {
    assert.equal(mod.status, "stub");
    assert.equal(mod.phase, "P3");
  }
  assert.equal(modulesForSubtypes(["comedian"]).length, 0, "comedian is design only this sprint");
});
