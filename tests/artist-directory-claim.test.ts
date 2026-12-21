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
