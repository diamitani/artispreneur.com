import test from "node:test";
import assert from "node:assert/strict";
import { buildPitch, onDomain, outletDomain } from "../lib/submit/pitch";

test("outlet domains skip shared platforms and pages stay on the outlet", () => {
  assert.equal(outletDomain("www.example-radio.org/about"), "example-radio.org");
  assert.equal(outletDomain("https://open.spotify.com/playlist/x"), null);
  assert.ok(onDomain("https://submit.example-radio.org/music", "example-radio.org"));
  assert.ok(!onDomain("https://example-radio.org.evil.test/", "example-radio.org"));
});

test("pitch has the link, one blank and a one-line subject", () => {
  const p = buildPitch({ artistName: "Nova\nBcc: x", songTitle: "Glow", songLink: "https://example.test/glow", outlet: "Night Radio" });
  assert.ok(!p.subject.includes("\n"));
  assert.ok(p.body.includes("https://example.test/glow"));
  assert.ok(/\[Add one line/.test(p.body));
});
