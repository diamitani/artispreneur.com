import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchCollection, resetSpotifyTokenCache, CollectionError } from "../lib/catana/dsp-collection";
import { parseCollectionUrl } from "../lib/catana/dsp-collection-parse";

const ID = (c: string) => c.repeat(22);
type Call = { url: string; method?: string; headers?: Record<string, string> };

function fakeFetch(routes: Record<string, { status?: number; json?: unknown; html?: string }>, calls: Call[]) {
  return (async (url: string, opts: any = {}) => {
    calls.push({ url, method: opts.method, headers: opts.headers });
    assert.ok(opts.allowedHost(new URL(url).hostname), `host allowed: ${url}`);
    const key = Object.keys(routes).find((k) => url.startsWith(k));
    if (!key) return { status: 404, headers: {}, body: Buffer.from("{}") };
    const r = routes[key];
    return { status: r.status ?? 200, headers: {}, body: Buffer.from(r.html ?? JSON.stringify(r.json)) };
  }) as any;
}

test("Spotify with keys: official API, full album and ISRCs", async () => {
  resetSpotifyTokenCache();
  const calls: Call[] = [];
  const album = ID("A");
  const fetcher = fakeFetch({
    "https://accounts.spotify.com/api/token": { json: { access_token: "tok", expires_in: 3600 } },
    [`https://api.spotify.com/v1/albums/${album}`]: { json: { id: album, name: "LP", label: "Indie", release_date: "2024-01-05", external_ids: { upc: "123456789012" }, artists: [{ name: "Me" }], images: [],
      tracks: { items: [{ id: ID("x"), name: "One", duration_ms: 100000, artists: [{ name: "Me" }] }, { id: ID("y"), name: "Two", duration_ms: 120000, artists: [{ name: "Me" }] }], next: null } } },
    "https://api.spotify.com/v1/tracks?ids=": { json: { tracks: [{ id: ID("x"), external_ids: { isrc: "QZABC2400001" } }, { id: ID("y"), external_ids: { isrc: "QZABC2400002" } }] } },
  }, calls);
  const r = await fetchCollection(parseCollectionUrl(`https://open.spotify.com/album/${album}`)!, { env: { SPOTIFY_CLIENT_ID: "id", SPOTIFY_CLIENT_SECRET: "secret" }, fetcher });
  assert.equal(r.via, "spotify-api");
  assert.deepEqual(r.tracks.map((t) => [t.title, t.isrc, t.upc, t.label]), [["One", "QZABC2400001", "123456789012", "Indie"], ["Two", "QZABC2400002", "123456789012", "Indie"]]);
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[1].headers?.Authorization, "Bearer tok");
});

test("Spotify keys refused: falls back to the public page and says so", async () => {
  resetSpotifyTokenCache();
  const calls: Call[] = [];
  const album = ID("B");
  const html = `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { state: { data: { entity: { title: "LP", subtitle: "Me", trackList: [{ uri: `spotify:track:${ID("z")}`, title: "Only", subtitle: "Me", duration: 90000 }] } } } } } })}</script>`;
  const fetcher = fakeFetch({
    "https://accounts.spotify.com/api/token": { status: 400, json: { error: "invalid_client" } },
    [`https://open.spotify.com/embed/album/${album}`]: { html },
  }, calls);
  const r = await fetchCollection(parseCollectionUrl(`https://open.spotify.com/album/${album}`)!, { env: { SPOTIFY_CLIENT_ID: "bad", SPOTIFY_CLIENT_SECRET: "bad" }, fetcher });
  assert.equal(r.via, "spotify-embed");
  assert.equal(r.tracks[0].title, "Only");
  assert.match(r.notes[0], /public page instead/);
  assert.ok(!r.notes[0].includes("bad"), "never echoes keys");
});

test("Spotify artist with keys: discography, only tracks the artist is credited on", async () => {
  resetSpotifyTokenCache();
  const calls: Call[] = [];
  const artist = ID("C");
  const mine = { id: ID("m"), name: "Mine", duration_ms: 100000, artists: [{ id: artist, name: "Me" }] };
  const theirs = { id: ID("t"), name: "Theirs", duration_ms: 100000, artists: [{ id: ID("o"), name: "Other" }] };
  const fetcher = fakeFetch({
    "https://accounts.spotify.com/api/token": { json: { access_token: "tok", expires_in: 3600 } },
    [`https://api.spotify.com/v1/artists/${artist}/albums`]: { json: { items: [{ id: ID("1") }, { id: ID("2") }], next: null } },
    [`https://api.spotify.com/v1/artists/${artist}`]: { json: { name: "Me", images: [{ url: "https://img/me" }] } },
    [`https://api.spotify.com/v1/albums/${ID("1")}`]: { json: { id: ID("1"), name: "LP", tracks: { items: [mine] } } },
    [`https://api.spotify.com/v1/albums/${ID("2")}`]: { json: { id: ID("2"), name: "Compilation", tracks: { items: [theirs, mine] } } },
    "https://api.spotify.com/v1/tracks?ids=": { status: 403, json: {} },
  }, calls);
  const r = await fetchCollection(parseCollectionUrl(`https://open.spotify.com/artist/${artist}`)!, { env: { SPOTIFY_CLIENT_ID: "id", SPOTIFY_CLIENT_SECRET: "s" }, fetcher });
  assert.equal(r.title, "Me");
  assert.deepEqual(r.tracks.map((t) => t.title), ["Mine"]); // compilation copy folded, other artist dropped
  assert.match(r.notes.join(" "), /did not return ISRCs/);
});

test("Apple artist: every album looked up, other artists' songs dropped", async () => {
  const calls: Call[] = [];
  const fetcher = fakeFetch({
    "https://itunes.apple.com/lookup?country=us&id=909253&entity=album": { json: { results: [
      { wrapperType: "artist", artistName: "Jack Johnson", artistId: 909253 },
      { wrapperType: "collection", collectionId: 111 }, { wrapperType: "collection", collectionId: 222 },
    ] } },
    "https://itunes.apple.com/lookup?country=us&id=111&entity=song": { json: { results: [
      { wrapperType: "collection", collectionName: "One" },
      { wrapperType: "track", kind: "song", trackId: 1001, trackName: "A", artistName: "Jack Johnson", artistId: 909253, trackTimeMillis: 200000 },
    ] } },
    "https://itunes.apple.com/lookup?country=us&id=222&entity=song": { json: { results: [
      { wrapperType: "collection", collectionName: "Soundtrack" },
      { wrapperType: "track", kind: "song", trackId: 2001, trackName: "B", artistName: "Someone Else", artistId: 5, trackTimeMillis: 200000 },
      { wrapperType: "track", kind: "song", trackId: 2002, trackName: "C", artistName: "Jack Johnson & Friends", artistId: 6, trackTimeMillis: 150000 },
    ] } },
  }, calls);
  const r = await fetchCollection(parseCollectionUrl("https://music.apple.com/us/artist/jack-johnson/909253")!, { fetcher });
  assert.equal(r.via, "itunes-lookup");
  assert.deepEqual(r.tracks.map((t) => t.title), ["A", "C"]);
  assert.ok(calls.every((c) => c.url.startsWith("https://itunes.apple.com/")));
});

test("empty or missing collections fail clearly", async () => {
  const fetcher = fakeFetch({ "https://itunes.apple.com/": { json: { resultCount: 0, results: [] } } }, []);
  await assert.rejects(fetchCollection(parseCollectionUrl("https://music.apple.com/us/album/x/123456")!, { fetcher }), (e: unknown) => e instanceof CollectionError && e.status === 404);
});
