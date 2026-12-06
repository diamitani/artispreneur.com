import assert from "node:assert/strict";
import { JOURNEY, getJourneyStage, journeyCards } from "../lib/journey";
import { RESERVED_SLUGS } from "../lib/vanity";

assert.deepEqual(JOURNEY.map((s) => s.id), ["start", "run", "grow"]);
for (const s of JOURNEY) {
  assert.equal(getJourneyStage(s.id), s);
  const cards = journeyCards(s); // throws if any slug is missing from the skills catalog
  assert.equal(cards.length, s.slugs.length);
  for (const c of cards) assert.ok(c.name && c.href.startsWith("/services/"));
}
assert.ok(RESERVED_SLUGS.has("journey"));
console.log("journey ok");
