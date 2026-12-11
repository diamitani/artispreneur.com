import { test } from "node:test";
import assert from "node:assert/strict";
import { runEpkSkill } from "../../lib/epk/executable-skill";

const brief = { audience: "booking", variants: ["paper-gallery", "signal-poster"], artist: {
  artistName: "Nova Vale", genreMain: "Indie soul", currentCity: "Chicago, IL", artistType: ["Singer", "Producer"], emailAddress: "booking@novavale.example",
  releases: [{ title: "Night Bus", type: "Single", date: "2026-10-15" }],
} };
const fakePdf = Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(1500)]);

test("same validated facts yield different layouts and explicit missing-intake receipts", async () => {
  const result = await runEpkSkill(brief, async (_html, audience) => { assert.equal(audience, "booking"); return fakePdf; });
  assert.equal(result.published, false);
  assert.equal(result.musicLinksVerified, false);
  assert.notEqual(result.variants[0].html, result.variants[1].html);
  for (const variant of result.variants) {
    assert.match(variant.html, /Nova|NOVA/);
    assert.match(variant.html, /Night Bus|NIGHT BUS/);
    assert.match(variant.html, /booking@novavale\.example/);
    assert.equal(variant.receipt.status, "needs_input");
    assert.match(variant.receipt.gates?.find(g => g.id === "G1")?.detail ?? "", /Spotify or Apple Music/);
  }
});

test("rejects unsafe links, nonexistent dates and non-PDF render results", async () => {
  const impossible = async () => { throw new Error("renderer should not be called"); };
  await assert.rejects(runEpkSkill({ ...brief, artist: { ...brief.artist, spotifyLink: "http://open.spotify.com/artist/example" } }, impossible), /[Ii]nvalid/);
  await assert.rejects(runEpkSkill({ ...brief, artist: { ...brief.artist, releases: [{ title: "Night Bus", type: "Single", date: "2026-02-30" }] } }, impossible), /[Ii]nvalid/);
  await assert.rejects(runEpkSkill(brief, async () => Buffer.alloc(2000)), /PDF was not rendered/);
});
