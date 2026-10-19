import test from "node:test";
import assert from "node:assert/strict";
import { DRAFT_CRITERIA, checkDraft, unsourcedClaims, verifyCompletion } from "../../lib/rostr/verification";

const FACTS = [
  "Artist: Maya Reyes, singer-songwriter from Atlanta, GA.",
  "Debut EP \"Southbound\" (2023), single \"Porches\".",
  "12,400 monthly listeners on Spotify. Instagram https://instagram.com/mayareyesmusic @mayareyesmusic",
  "Contact maya@mayareyes.com. Played Eddie's Attic in Decatur.",
].join("\n");

test("sourced drafts pass the claims check", () => {
  const draft = [
    "**Short Bio**",
    "Maya Reyes is a singer-songwriter from Atlanta. Her debut EP \"Southbound\" arrived in 2023,",
    "followed by the single \"Porches\". She has played Eddie's Attic and reaches fans on Spotify and Instagram.",
    "Find her at https://instagram.com/mayareyesmusic, @mayareyesmusic or maya@mayareyes.com.",
  ].join("\n");
  assert.deepEqual(unsourcedClaims(FACTS, draft), []);
});

test("generic industry vocabulary is not a fabrication", () => {
  const draft = "A pitch for New Music Friday and Apple Music editorial, plus a Rolling Stone style angle.";
  assert.deepEqual(unsourcedClaims(FACTS, draft), []);
});

test("headings and bold labels are structure, not claims", () => {
  const draft = "## Press Pitch\n\n**Short Bio**\n\n- **Genre:** soul\n\nMaya Reyes writes songs.";
  assert.deepEqual(unsourcedClaims("Maya Reyes writes songs. Genre: soul", draft), []);
});

test("single capitalized words are never checked", () => {
  const draft = "She channels Beyonce vibes over Trap drums with a little Gospel.";
  assert.deepEqual(unsourcedClaims(FACTS, draft), []);
});

test("combinations of supplied words are re-derived, not invented", () => {
  const facts = "Recorded the River tape. The Sessions crew mixed it.";
  assert.deepEqual(unsourcedClaims(facts, "The River Sessions is her rawest work."), []);
});

test("invented names, titles, links and contacts are flagged", () => {
  const draft = [
    "Maya Reyes has toured with The Rolling Stones and played The Basement East.",
    "Her song \"Golden Hour\" is a fan favorite.",
    "Follow @mayamusic at https://mayareyes.com and email team@mayareyes.com.",
  ].join("\n");
  const missing = unsourcedClaims(FACTS, draft);
  for (const claim of ["The Rolling Stones", "The Basement East", "\"Golden Hour\"", "@mayamusic", "https://mayareyes.com", "team@mayareyes.com"]) {
    assert.ok(missing.includes(claim), `expected ${claim} flagged in ${JSON.stringify(missing)}`);
  }
});

test("checkDraft maps the claims criterion into the receipt", () => {
  const criteria = [DRAFT_CRITERIA.claimsSourced, "Artist reviews and approves the draft before using it"];
  const clean = checkDraft(FACTS, "Maya Reyes is a singer-songwriter from Atlanta.", criteria, "run:1");
  assert.equal(clean[0].state, "passed");
  assert.equal(clean[0].kind, "source_readback");
  const dirty = checkDraft(FACTS, "She signed with Blue Note Records and moved to Los Angeles.", criteria, "run:1");
  assert.equal(dirty[0].state, "failed");
  assert.match(dirty[0].rejectionReason ?? "", /Blue Note Records/);
  const receipt = verifyCompletion("goal", criteria, dirty);
  assert.deepEqual(receipt.rejected, [DRAFT_CRITERIA.claimsSourced]);
  assert.equal(receipt.complete, false);
});
