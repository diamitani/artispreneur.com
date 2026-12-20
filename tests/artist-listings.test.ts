import test from "node:test";
import assert from "node:assert/strict";
import { cleanListingInput, normalizeUrl, parseCsv, parseImportCsv, slugify } from "../lib/artist-listing-shared";

test("slugify makes safe URL slugs", () => {
  assert.equal(slugify("Jay Rivers"), "jay-rivers");
  assert.equal(slugify("  Beyoncé & Jay-Z!! "), "beyonce-and-jay-z");
  assert.equal(slugify("!!!"), "");
  assert.match(slugify("x".repeat(100)), /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test("normalizeUrl only allows http(s) links", () => {
  assert.equal(normalizeUrl("instagram.com/jay"), "https://instagram.com/jay");
  assert.equal(normalizeUrl("javascript:alert(1)"), "");
  assert.equal(normalizeUrl("@jay"), "");
  assert.equal(normalizeUrl("not a url"), "");
  assert.equal(normalizeUrl(""), "");
});

test("cleanListingInput requires a name and rejects bad links", () => {
  assert.equal(cleanListingInput({ name: "  " }).ok, false);
  const bad = cleanListingInput({ name: "Jay", websiteUrl: "javascript:alert(1)" });
  assert.equal(bad.ok, false);
  const good = cleanListingInput({ name: "Jay Rivers", links: { spotify: "open.spotify.com/artist/1" }, bookingEmail: "Book@Jay.com" });
  assert.ok(good.ok);
  if (good.ok) {
    assert.equal(good.value.slug, "jay-rivers");
    assert.equal(good.value.links.spotify, "https://open.spotify.com/artist/1");
    assert.equal(good.value.bookingEmail, "book@jay.com");
    assert.equal(good.value.isPublished, true);
  }
});

test("cleanListingInput preserves an explicit safe directory handle", () => {
  const listing = cleanListingInput({ name: "A name that does not need to be URL-safe", slug: "artist-verified-handle" });
  assert.ok(listing.ok);
  if (listing.ok) assert.equal(listing.value.slug, "artist-verified-handle");
});

test("parseCsv handles quotes, commas, CRLF and BOM", () => {
  const rows = parseCsv('﻿name,bio\r\n"Rivers, Jay","He said ""hi"""\r\nElena,ok\r\n');
  assert.deepEqual(rows, [["name", "bio"], ["Rivers, Jay", 'He said "hi"'], ["Elena", "ok"]]);
});

test("parseImportCsv maps flexible headers, skips bad rows, dedupes slugs", () => {
  const csv = [
    "Artist,Genre,Location,Instagram,Email",
    "Jay Rivers,R&B,Chicago,instagram.com/jay,Jay@Mail.com",
    ",Pop,Miami,,",
    "Jay Rivers,R&B,Chicago,,",
    "Elena Cruz,Latin,Miami,javascript:alert(1),",
  ].join("\n");
  const { rows, errors } = parseImportCsv(csv);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].input.slug, "jay-rivers");
  assert.equal(rows[0].input.city, "Chicago");
  assert.equal(rows[0].input.links?.instagram, "https://instagram.com/jay");
  assert.equal(rows[0].contactEmail, "jay@mail.com");
  assert.equal(rows[1].input.links?.instagram, undefined);
  assert.equal(errors.length, 3); // no name, duplicate slug, dropped bad link
});

test("parseImportCsv requires a name column", () => {
  const { rows, errors } = parseImportCsv("genre,city\nR&B,Chicago");
  assert.equal(rows.length, 0);
  assert.match(errors[0], /name/);
});


test("imported scheme-less directory websites become external http(s) URLs", () => {
  assert.equal(normalizeUrl("www.hideoutchicago.com"), "https://www.hideoutchicago.com/");
  assert.equal(normalizeUrl("data:text/html,test"), "");
  assert.equal(normalizeUrl("/app/settings"), "");
});
