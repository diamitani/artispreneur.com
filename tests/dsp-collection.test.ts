import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseCollectionUrl, parseSpotifyEmbed, mapSpotifyAlbum, applySpotifyIsrcs, mapItunesSongs,
  itunesHeader, itunesAlbumIds, appleArtwork, dedupeCollectionTracks, type CollectionTrack,
} from "../lib/catana/dsp-collection-parse";
import { canonicalDspUrl, planDspImport, buildLinkMerge, buildDspTrackRow } from "../lib/catana/dsp-import-plan";

const SP_ALBUM = "4aawyAB9vmqN3uQ7FjRGTy";
const SP_T1 = "6OmhkSOpvYBokMKQxpIGx2";
const SP_T2 = "2iblMMIgSznA464mNov7A8";

test("collection links: Spotify album/artist/playlist and Apple album/artist; tracks and junk refused", () => {
  assert.deepEqual(parseCollectionUrl(`https://open.spotify.com/album/${SP_ALBUM}?si=x`), { platform: "spotify", kind: "album", id: SP_ALBUM, url: `https://open.spotify.com/album/${SP_ALBUM}` });
  assert.equal(parseCollectionUrl(`https://open.spotify.com/intl-de/artist/${SP_ALBUM}`)?.kind, "artist");
  assert.equal(parseCollectionUrl(`https://open.spotify.com/playlist/${SP_ALBUM}`)?.kind, "playlist");
  assert.deepEqual(parseCollectionUrl("https://music.apple.com/gb/album/some-name/1440857781"), { platform: "apple_music", kind: "album", id: "1440857781", country: "gb", url: "https://music.apple.com/gb/album/1440857781" });
  assert.equal(parseCollectionUrl("https://music.apple.com/us/artist/jack-johnson/909253")?.kind, "artist");
  for (const bad of [
    `https://open.spotify.com/track/${SP_T1}`, // a single track goes through the track path
    "https://music.apple.com/us/album/x/1440857781?i=1440857786", // a song inside an album
    `http://open.spotify.com/album/${SP_ALBUM}`,
    `https://open.spotify.com.evil.test/album/${SP_ALBUM}`,
    "https://open.spotify.com/album/short",
    "https://youtube.com/@artist",
    "not a url",
  ]) assert.equal(parseCollectionUrl(bad), null, bad);
});

test("Apple song links canonicalise to /song/ID so album tracks never collide", () => {
  assert.equal(canonicalDspUrl("https://music.apple.com/us/album/better-together/1440857781?i=1440857786&uo=4"), "https://music.apple.com/us/song/1440857786");
  assert.equal(canonicalDspUrl("https://music.apple.com/us/song/better-together/1440857786"), "https://music.apple.com/us/song/1440857786");
  assert.equal(canonicalDspUrl("https://music.apple.com/us/album/better-together/1440857781"), null);
  assert.equal(canonicalDspUrl("https://music.apple.com/us/artist/jack-johnson/909253"), null);
});

function embedHtml(entity: unknown) {
  return `<html><script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { state: { data: { entity } } } } })}</script></html>`;
}

test("Spotify embed page: full album track list with artists, length and art", () => {
  const ref = parseCollectionUrl(`https://open.spotify.com/album/${SP_ALBUM}`)!;
  const r = parseSpotifyEmbed(embedHtml({
    title: "Global Warming", subtitle: "Pitbull",
    visualIdentity: { image: [{ url: "https://img/small", maxWidth: 64 }, { url: "https://img/big", maxWidth: 640 }] },
    trackList: [
      { uri: `spotify:track:${SP_T1}`, title: "Global Warming (feat. Sensato)", subtitle: "Pitbull, Sensato", duration: 85400, isExplicit: true },
      { uri: "spotify:episode:nope", title: "Not a track" },
    ],
  }), ref)!;
  assert.equal(r.via, "spotify-embed");
  assert.equal(r.complete, true);
  assert.equal(r.title, "Global Warming");
  assert.equal(r.coverArtUrl, "https://img/big");
  assert.equal(r.tracks.length, 1);
  assert.deepEqual(
    { url: r.tracks[0].url, artist: r.tracks[0].artist, dur: r.tracks[0].durationSeconds, explicit: r.tracks[0].explicit, album: r.tracks[0].albumTitle },
    { url: `https://open.spotify.com/track/${SP_T1}`, artist: "Pitbull, Sensato", dur: 85, explicit: true, album: "Global Warming" },
  );
  // An artist page without API keys only carries top tracks: say so.
  const artist = parseSpotifyEmbed(embedHtml({ title: "Pitbull", subtitle: "Top tracks", trackList: [] }), { ...ref, kind: "artist" })!;
  assert.equal(artist.complete, false);
  assert.match(artist.notes.join(" "), /SPOTIFY_CLIENT_ID/);
  assert.equal(parseSpotifyEmbed("<html>no data</html>", ref), null);
});

test("Spotify Web API album: ISRC, UPC, label, release date, track numbers", () => {
  const tracks = mapSpotifyAlbum({
    id: SP_ALBUM, name: "Album", release_date: "2012-11-16", label: "RCA", external_ids: { upc: "886443671584" },
    images: [{ url: "https://img/640", width: 640 }],
    tracks: { items: [
      { id: SP_T1, name: "One", duration_ms: 200000, explicit: false, track_number: 1, disc_number: 1, artists: [{ name: "A" }, { name: "B" }] },
      { id: SP_T2, name: "Two", duration_ms: 180400, track_number: 2, disc_number: 1, artists: [{ name: "A" }] },
    ] },
  });
  assert.equal(tracks.length, 2);
  assert.deepEqual({ ...tracks[0], coverArtUrl: undefined }, {
    platform: "spotify", url: `https://open.spotify.com/track/${SP_T1}`, platformTrackId: SP_T1, title: "One", artist: "A, B",
    durationSeconds: 200, explicit: false, isrc: undefined, albumTitle: "Album", albumId: SP_ALBUM, upc: "886443671584",
    label: "RCA", releaseDate: "2012-11-16", trackNumber: 1, discNumber: 1, coverArtUrl: undefined,
  });
  assert.equal(applySpotifyIsrcs(tracks, { tracks: [{ id: SP_T1, external_ids: { isrc: "us-rc1-12-00001" } }, { id: SP_T2, external_ids: { isrc: "junk" } }] }), 1);
  assert.equal(tracks[0].isrc, "USRC11200001");
  assert.equal(tracks[1].isrc, undefined);
});

test("Apple lookup: genre, release date, numbers and 1000px art", () => {
  const json = { results: [
    { wrapperType: "collection", collectionName: "In Between Dreams", artistName: "Jack Johnson", artworkUrl100: "https://is1.mzstatic.com/a/100x100bb.jpg", collectionId: 1440857781 },
    { wrapperType: "track", kind: "song", trackId: 1440857786, trackName: "Better Together", artistName: "Jack Johnson", collectionName: "In Between Dreams", collectionId: 1440857781, trackTimeMillis: 207679, trackExplicitness: "notExplicit", releaseDate: "2005-01-01T12:00:00Z", trackNumber: 1, discNumber: 1, primaryGenreName: "Rock", artworkUrl100: "https://is1.mzstatic.com/a/100x100bb.jpg" },
    { wrapperType: "track", kind: "music-video", trackId: 5, trackName: "Video" },
  ] };
  assert.deepEqual(itunesHeader(json), { title: "In Between Dreams", artist: "Jack Johnson", coverArtUrl: "https://is1.mzstatic.com/a/1000x1000bb.jpg" });
  const [song, ...rest] = mapItunesSongs(json, "us");
  assert.equal(rest.length, 0);
  assert.equal(song.url, "https://music.apple.com/us/song/1440857786");
  assert.equal(song.genre, "Rock");
  assert.equal(song.releaseDate, "2005-01-01");
  assert.equal(song.durationSeconds, 208);
  assert.equal(song.explicit, false);
  assert.deepEqual(itunesAlbumIds(json), ["1440857781"]);
  assert.equal(appleArtwork("http://insecure/100x100bb.jpg"), undefined);
});

test("dedupe: same ISRC or same title+length folds; different versions stay", () => {
  const t = (id: string, title: string, dur: number, isrc?: string, label?: string): CollectionTrack =>
    ({ platform: "spotify", url: `https://open.spotify.com/track/${id}`, platformTrackId: id, title, artist: "A", durationSeconds: dur, isrc, label });
  const { tracks, duplicates } = dedupeCollectionTracks([
    t("a".repeat(22), "Song", 200, "USAAA0000001"),
    t("b".repeat(22), "Song (Single)", 200, "USAAA0000001"),
    t("c".repeat(22), "Other", 150),
    t("d".repeat(22), "other", 150.6 as number, undefined, "Label X"),
    t("e".repeat(22), "Other", 240),
    t("a".repeat(22), "Song", 200),
  ]);
  assert.equal(duplicates, 3);
  assert.deepEqual(tracks.map((x) => x.platformTrackId[0]), ["a", "c", "e"]);
  assert.equal(tracks[1].label, "Label X"); // fact from the folded copy kept
});

test("plan: ISRC and stored platform id count as exact matches", () => {
  const src = { platform: "spotify" as const, url: `https://open.spotify.com/track/${SP_T1}`, title: "Renamed by platform", artist: "A", platformTrackId: SP_T1, isrc: "USRC11200001" };
  assert.equal(planDspImport(src, [{ id: "x", title: "My title", isrc: "US-RC1-12-00001" }]).matchedId, "x");
  assert.equal(planDspImport({ ...src, isrc: undefined }, [{ id: "y", title: "Mine", metadata: { platform_ids: { spotify: SP_T1 } } }]).matchedId, "y");
  assert.equal(planDspImport({ ...src, isrc: undefined }, []).decision, "create");
});

test("confirming a match adds the link and fills only empty fields — never title, genre or rights", () => {
  const existing = {
    id: "t1", title: "Artist's Title", isrc: null, duration_seconds: 199, primary_genre: "Afrobeats",
    cover_art_url: null, release_date: null, dsp_links: { youtube: "https://www.youtube.com/watch?v=abcdefghijk" },
    metadata: { rights: { status: "verified" }, extraction: { sources: { title: "artist" } } },
  };
  const source = { platform: "spotify" as const, url: `https://open.spotify.com/track/${SP_T1}?si=1`, title: "Platform Title", artist: "A",
    platformTrackId: SP_T1, durationSeconds: 200, coverArtUrl: "https://img/640", isrc: "USRC11200001", releaseDate: "2024-05-01", genre: "Pop", label: "RCA" };
  const merge = buildLinkMerge(existing, source, "2026-12-15T00:00:00.000Z")!;
  assert.deepEqual(merge.added, ["Spotify link", "cover art", "ISRC", "release date"]);
  const p = merge.patch as any;
  assert.equal(p.title, undefined);
  assert.equal(p.primary_genre, undefined);
  assert.equal(p.duration_seconds, undefined); // already set by the artist
  assert.deepEqual(p.dsp_links, { youtube: "https://www.youtube.com/watch?v=abcdefghijk", spotify: `https://open.spotify.com/track/${SP_T1}` });
  assert.equal(p.metadata.rights.status, "verified");
  assert.equal(p.metadata.extraction.sources.title, "artist");
  assert.equal(p.metadata.extraction.sources.isrc, "spotify-link");
  assert.equal(p.metadata.platform_ids.spotify, SP_T1);
  assert.equal(p.metadata.dsp_sources.spotify.label, "RCA");
  // Second confirm of the same link changes nothing.
  const after = { ...existing, ...p };
  assert.equal(buildLinkMerge(after, source), null);
  // A different link already stored for the platform is kept, not replaced.
  const other = buildLinkMerge({ ...existing, dsp_links: { spotify: "https://open.spotify.com/track/" + SP_T2 } }, source)!;
  assert.equal((other.patch as any).dsp_links, undefined);
});

test("new rows from a crawl are metadata-only, rights unverified, and keep platform facts", () => {
  const row = buildDspTrackRow({
    id: "id1", userId: "u", workspaceId: "w", status: "released", kind: "reviewed-dsp-collection-v1",
    collection: { url: "https://music.apple.com/us/album/1", title: "LP", kind: "album" },
    source: { platform: "apple_music", url: "https://music.apple.com/us/song/123456", title: "Song", artist: "A", platformTrackId: "123456",
      genre: "Rock", releaseDate: "2005", trackNumber: 3, durationSeconds: 200 },
  });
  assert.equal(row.audio_file_url, null);
  assert.equal(row.primary_genre, "Rock");
  assert.equal(row.release_date, null); // a bare year is not a full date
  assert.equal(row.metadata.rights.status, "unverified");
  assert.equal(row.metadata.track_number, 3);
  assert.equal(row.metadata.extraction.sources.primary_genre, "apple_music-link");
  assert.equal(row.metadata.source.collection?.title, "LP");
});
