import assert from "node:assert/strict";
import test from "node:test";
import {
  artistInitials,
  extractImageUrl,
  paginateArtists,
  toPublicArtistProfile,
} from "../lib/talent-index/artist-directory";
import { searchEntities } from "../lib/talent-index/search";
import type { TalentEntity } from "../lib/talent-index/types";

function fixtureArtist(i: number): TalentEntity {
  return {
    id: `id-${i}`,
    publicId: `artist-${i}`,
    entityType: "person",
    canonicalName: `Fixture Artist ${i}`,
    aliases: [],
    status: "active",
    city: i % 10 === 0 ? "Chicago" : null,
    region: null,
    countryCode: "US",
    summary: null,
    roles: ["artist"],
    genres: i % 3 === 0 ? ["indie"] : [],
    skills: [],
    instruments: [],
    languages: [],
    organizationName: null,
    availability: null,
    verificationStatus: "unverified",
    confidence: 0.6,
    completenessScore: 0.5,
    contactabilityScore: 0,
    contactRouteExists: false,
    lastVerifiedAt: null,
    updatedAt: "2026-12-20T00:00:00Z",
    artistListingId: null,
    directoryListingId: null,
    venueId: null,
    imageUrl: i === 1 ? "https://example.com/a.jpg" : null,
    publicLinks: [{ scheme: "soundcloud", url: `https://soundcloud.com/fixture-${i}` }],
    followers: i === 1 ? 12345 : null,
  };
}

test("18,041-scale artist directory search and pagination", () => {
  const entities = Array.from({ length: 18041 }, (_, i) => fixtureArtist(i + 1));
  const page1 = searchEntities(entities, { role: "artist", sort: "name", limit: 48, offset: 0 });
  assert.equal(page1.total, 18041);
  assert.equal(page1.results.length, 48);
  const last = searchEntities(entities, { role: "artist", sort: "name", limit: 48, offset: 18000 });
  assert.equal(last.results.length, 41);
  const paged = paginateArtists(page1.results, page1.total, 1, 48);
  assert.equal(paged.pageCount, 376);
  const found = searchEntities(entities, { role: "artist", q: "Fixture Artist 18041" });
  assert.equal(found.results[0]?.publicId, "artist-18041");
});

test("image only from direct image URL, initials otherwise, no private fields", () => {
  assert.equal(extractImageUrl(["https://soundcloud.com/someone"]), null);
  assert.equal(extractImageUrl(["https://cdn.example.com/pic.webp?x=1"]), "https://cdn.example.com/pic.webp?x=1");
  assert.equal(artistInitials("Pat Dia"), "PD");
  const profile = toPublicArtistProfile(fixtureArtist(2));
  assert.equal(profile.imageUrl, null);
  assert.equal(profile.initials, "FA");
  assert.equal(profile.claimHref, "/talent-index/artist-2#claim");
  const json = JSON.stringify(profile);
  assert.ok(!/email|phone|contactPoint/i.test(json));
  const withImage = toPublicArtistProfile(fixtureArtist(1));
  assert.equal(withImage.imageUrl, "https://example.com/a.jpg");
  assert.equal(withImage.followers, 12345);
  assert.equal(withImage.links[0]?.label, "SoundCloud");
});

import {
  artistDirectoryFacets,
  artistDirectoryHref,
  filterArtistProfiles,
  mergeArtistProfiles,
  paginateProfiles,
  parseArtistDirectoryParams,
  type PublicArtistProfile,
} from "../lib/talent-index/artist-directory";

function profile(i: number, over: Partial<PublicArtistProfile> = {}): PublicArtistProfile {
  return {
    publicId: `artist-${i}`,
    name: `Artist ${String(i).padStart(5, "0")}`,
    initials: "A",
    imageUrl: null,
    location: i % 10 === 0 ? "Chicago, IL, US" : null,
    roles: ["artist"],
    genres: i % 3 === 0 ? ["indie"] : [],
    followers: i * 100,
    links: i % 2 === 0 ? [{ scheme: "soundcloud", label: "SoundCloud", url: "https://soundcloud.com/x" }] : [{ scheme: "instagram", label: "Instagram", url: "https://instagram.com/x" }],
    claimed: i % 100 === 0,
    claimHref: `/talent-index/artist-${i}#claim`,
    profileHref: `/talent-index/artist-${i}`,
    ...over,
  };
}

test("unified directory: one list, no featured section, claimed page wins same name", () => {
  const index = [profile(1, { name: "Patrick Diamitani" }), profile(2)];
  const claimed = [profile(99, { name: "Patrick Diamitani", claimed: true, profileHref: "/artists/patrick" })];
  const merged = mergeArtistProfiles(index, claimed);
  assert.equal(merged.length, 2);
  assert.equal(merged.filter((p) => p.name === "Patrick Diamitani").length, 1);
  assert.equal(merged.find((p) => p.name === "Patrick Diamitani")?.profileHref, "/artists/patrick");
});

test("filters, sort, facets, and pagination at 18k scale", () => {
  const all = Array.from({ length: 18041 }, (_, i) => profile(i + 1));
  const facets = artistDirectoryFacets(all);
  assert.equal(facets.platforms.find((p) => p.value === "soundcloud")?.count, 9020);
  assert.equal(facets.claimed, 180);

  const chicago = filterArtistProfiles(all, parseArtistDirectoryParams({ location: "chicago" }));
  assert.equal(chicago.length, 1804);
  const indieSoundcloud = filterArtistProfiles(all, parseArtistDirectoryParams({ genre: "indie", platform: "soundcloud" }));
  assert.ok(indieSoundcloud.every((p) => p.genres.includes("indie") && p.links[0].scheme === "soundcloud"));
  const big = filterArtistProfiles(all, parseArtistDirectoryParams({ followers: "100k", sort: "followers" }));
  assert.ok(big.length > 0 && (big[0].followers ?? 0) >= (big[1].followers ?? 0));
  const unclaimed = filterArtistProfiles(all, parseArtistDirectoryParams({ claimed: "unclaimed" }));
  assert.ok(unclaimed.every((p) => !p.claimed));

  const page = paginateProfiles(filterArtistProfiles(all, parseArtistDirectoryParams({})), 376, 48);
  assert.equal(page.pageCount, 376);
  assert.equal(page.profiles.length, 41);
  const clamped = paginateProfiles(all, 9999, 48);
  assert.equal(clamped.page, 376);
});

test("view toggle and filters live in shareable URL params", () => {
  const filters = parseArtistDirectoryParams({ q: "pat", view: "table", platform: "Instagram", page: "3" });
  assert.equal(filters.view, "table");
  assert.equal(filters.platform, "instagram");
  assert.equal(
    artistDirectoryHref(filters, { view: "grid" }),
    "/artists?q=pat&platform=instagram&page=3",
  );
  assert.equal(
    artistDirectoryHref(filters, { page: 4 }),
    "/artists?q=pat&platform=instagram&view=table&page=4",
  );
  const legacy = parseArtistDirectoryParams({ index_q: "pat", index_page: "2" });
  assert.equal(legacy.q, "pat");
  assert.equal(legacy.page, 2);
});

import { artistCompletenessScore, artistShuffleKey } from "../lib/talent-index/artist-directory";

test("default sort: most complete first, SoundCloud-only last, seeded shuffle stable", () => {
  const rich = profile(1, {
    followers: 50000,
    contactRouteExists: true,
    genres: ["indie"],
    location: "Chicago, IL, US",
    links: [
      { scheme: "instagram", label: "Instagram", url: "https://instagram.com/x" },
      { scheme: "website", label: "Website", url: "https://example.com" },
      { scheme: "spotify", label: "Spotify", url: "https://open.spotify.com/x" },
    ],
  });
  const soundcloudOnly = profile(2, {
    followers: null,
    genres: [],
    location: null,
    claimed: false,
    links: [{ scheme: "soundcloud", label: "SoundCloud", url: "https://soundcloud.com/x" }],
  });
  assert.ok(artistCompletenessScore(rich) > artistCompletenessScore(soundcloudOnly) + 50);
  assert.equal(parseArtistDirectoryParams({}).sort, "complete");
  const ordered = filterArtistProfiles([soundcloudOnly, rich], parseArtistDirectoryParams({}), "2026-12-21");
  assert.equal(ordered[0].publicId, rich.publicId);
  assert.equal(ordered[ordered.length - 1].publicId, soundcloudOnly.publicId);
  // Deterministic: same seed, same order; shuffle key stable.
  assert.equal(artistShuffleKey("artist-1", "2026-12-21"), artistShuffleKey("artist-1", "2026-12-21"));
  const again = filterArtistProfiles([soundcloudOnly, rich], parseArtistDirectoryParams({}), "2026-12-21");
  assert.deepEqual(again.map((p) => p.publicId), ordered.map((p) => p.publicId));
  // Explicit sorts still work.
  const byName = filterArtistProfiles([rich, soundcloudOnly], parseArtistDirectoryParams({ sort: "name" }), "2026-12-21");
  assert.equal(byName[0].name, "Artist 00001");
});

test("completeness pagination at 18,041 scale has no dupes or skips", () => {
  const all = Array.from({ length: 18041 }, (_, i) => profile(i + 1));
  const ordered = filterArtistProfiles(all, parseArtistDirectoryParams({}), "2026-12-21");
  const seen = new Set<string>();
  for (let page = 1; page <= 376; page++) {
    for (const p of paginateProfiles(ordered, page, 48).profiles) {
      assert.ok(!seen.has(p.publicId), `duplicate ${p.publicId}`);
      seen.add(p.publicId);
    }
  }
  assert.equal(seen.size, 18041);
  // Scores never increase as pages advance.
  const scores = ordered.map(artistCompletenessScore);
  for (let i = 1; i < scores.length; i++) assert.ok(scores[i] <= scores[i - 1]);
});

test("card subtitle never says location not listed; followers first", async () => {
  const { artistCardSubtitle, isDisplayableImageUrl } = await import(
    "../lib/talent-index/artist-directory"
  );
  const base = toPublicArtistProfile(fixtureArtist(1));
  assert.equal(artistCardSubtitle({ ...base, followers: 12345, location: null }), "12,345 followers");
  assert.equal(artistCardSubtitle({ ...base, followers: null, location: "Chicago, US" }), "Chicago, US");
  assert.equal(
    artistCardSubtitle({ ...base, followers: null, location: null, genres: ["indie"] }),
    "indie",
  );
  const bare = artistCardSubtitle({
    ...base, followers: null, location: null, genres: [], links: [], roles: [], claimed: false,
  });
  assert.equal(bare, "Artist listing");
  for (const s of [bare]) assert.doesNotMatch(s, /not listed|not found/i);
  assert.equal(isDisplayableImageUrl("https://scontent.cdninstagram.com/v/t51/pic"), true);
  assert.equal(isDisplayableImageUrl("https://i1.sndcdn.com/avatars-x-t500x500.jpg"), true);
  assert.equal(isDisplayableImageUrl("https://www.instagram.com/someone/"), false);
  assert.equal(isDisplayableImageUrl(null), false);
});
