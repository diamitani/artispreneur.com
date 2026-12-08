import test from "node:test";
import assert from "node:assert/strict";
import { findArtistLink, instagramHandle, parseCount, parseInstagramCard, parseSpotifyEmbed, releasesFromItunes, researchArtistLink, spotifyArtistId } from "../lib/epk/link-research";

test("ids and handles come only from the right hosts", () => {
  assert.equal(spotifyArtistId("https://open.spotify.com/artist/06HL4z0CvFAxyc27GXpf02?si=x"), "06HL4z0CvFAxyc27GXpf02");
  assert.equal(spotifyArtistId("https://evil.example/artist/06HL4z0CvFAxyc27GXpf02"), null);
  assert.equal(instagramHandle("https://www.instagram.com/theartispreneur/"), "theartispreneur");
  assert.equal(instagramHandle("https://www.instagram.com/p/abc/"), null);
});
test("counts parse", () => { assert.equal(parseCount("97.9M"), 97900000); assert.equal(parseCount("1,234"), 1234); assert.equal(parseCount("12.5K"), 12500); });
test("instagram card", () => {
  const html = `<meta property="og:title" content="Jay Doe (@jaydoe) • Instagram photos and videos"><meta property="og:description" content="1,204 Followers, 300 Following, 88 Posts - See Instagram photos and videos from Jay Doe (@jaydoe)"><meta property="og:image" content="https://x.example/a.jpg">`;
  const c = parseInstagramCard(html);
  assert.equal(c.name, "Jay Doe"); assert.equal(c.followers, 1204); assert.equal(c.image, "https://x.example/a.jpg");
});
test("spotify embed tracks", () => {
  const html = `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { state: { data: { entity: { name: "A", trackList: [{ title: "One" }, { title: "Two" }, { title: "One" }] } } } } } })}</script>`;
  assert.deepEqual(parseSpotifyEmbed(html), { name: "A", tracks: ["One", "Two"] });
});
test("itunes releases require exact artist name and sort newest first", () => {
  const r = releasesFromItunes([
    { wrapperType: "collection", artistName: "A", collectionName: "Old", releaseDate: "2019-01-01T00:00:00Z", trackCount: 10 },
    { wrapperType: "collection", artistName: "A", collectionName: "New - Single", releaseDate: "2024-05-02T00:00:00Z" },
    { wrapperType: "collection", artistName: "A Tribute Band", collectionName: "Cover", releaseDate: "2025-01-01T00:00:00Z" },
  ], "A");
  assert.deepEqual(r.map((x) => [x.title, x.type, x.date]), [["New", "Single", "2024-05-02"], ["Old", "Album", "2019-01-01"]]);
});
test("research returns only what the sources showed", async () => {
  const fetcher = async (url: string) => {
    if (url.includes("/embed/")) return { status: 200, body: Buffer.from(`<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { state: { data: { entity: { name: "Jay", trackList: [{ title: "Song" }] } } } } } })}</script>`) };
    if (url.includes("itunes")) return { status: 200, body: Buffer.from(JSON.stringify({ results: [] })) };
    return { status: 200, body: Buffer.from(`<meta property="og:title" content="Jay"/><meta property="og:description" content="Artist · 1.5K monthly listeners."/><meta property="og:image" content="https://i.scdn.co/x"/>`) };
  };
  const r = await researchArtistLink("https://open.spotify.com/artist/06HL4z0CvFAxyc27GXpf02", fetcher);
  assert.equal(r.ok, true); assert.equal(r.name, "Jay"); assert.equal(r.monthlyListeners, 1500); assert.deepEqual(r.topTracks, ["Song"]); assert.equal(r.bio, undefined); assert.equal(r.followers, undefined);
});
test("findArtistLink picks the artist link out of text", () => {
  assert.equal(findArtistLink("check https://open.spotify.com/artist/06HL4z0CvFAxyc27GXpf02, thanks"), "https://open.spotify.com/artist/06HL4z0CvFAxyc27GXpf02");
  assert.equal(findArtistLink("https://example.com/x"), null);
  assert.equal(findArtistLink("no link"), null);
});

import { classifyOtherLinks, findArtistLinks, fillFromResearch, pendingExtras } from "../lib/epk/link-research";
test("multiple links and uploaded photos merge into one build", () => {
  const t = "https://open.spotify.com/artist/06HL4z0CvFAxyc27GXpf02 https://www.instagram.com/taylorswift/ https://www.youtube.com/@taylorswift https://taylorswift.com https://www.rollingstone.com/music/review-1";
  assert.equal(findArtistLinks(t).length, 2);
  const o = classifyOtherLinks(t);
  assert.equal(o.youtubeLink, "https://www.youtube.com/@taylorswift");
  assert.equal(o.website, "https://taylorswift.com");
  assert.deepEqual(o.pressLinks, ["https://www.rollingstone.com/music/review-1"]);
  pendingExtras["u1"] = { at: Date.now(), fields: o, images: ["https://x/a.png", "https://x/b.png"] };
  const f = fillFromResearch("u1", { artistName: "A" }) as Record<string, unknown>;
  assert.equal(f.heroImageUrl, "https://x/a.png");
  assert.equal(f.bioImageUrl, "https://x/b.png");
  assert.equal((f.photoUrls as string[]).length, 2);
  assert.equal(f.youtubeLink, "https://www.youtube.com/@taylorswift");
});
