import assert from "node:assert/strict";
import { JOURNEY, getJourneyStage, journeyCards } from "../lib/journey";
import { RESERVED_SLUGS } from "../lib/vanity";
import { getFirstSessionJobs } from "../lib/skills/first-session";

assert.deepEqual(JOURNEY.map((s) => s.id), ["start", "run", "grow"]);
for (const s of JOURNEY) {
  assert.equal(getJourneyStage(s.id), s);
  const cards = journeyCards(s); // throws if any slug is missing from the skills catalog
  assert.equal(cards.length, s.slugs.length);
  for (const c of cards) assert.ok(c.name && c.href.startsWith("/services/"));
}
assert.ok(RESERVED_SLUGS.has("journey"));
assert.deepEqual(getFirstSessionJobs().map((job) => [job.id, job.href]), [
  ["start", "/journey/start"], ["run", "/journey/run"], ["grow", "/journey/grow"],
]);
assert.ok(JOURNEY[0].slugs.includes("get-ein") && JOURNEY[0].slugs.includes("create-split-sheet-agreement") && JOURNEY[0].slugs.includes("register-with-pro"));
assert.ok(JOURNEY[1].slugs.includes("create-an-epk") && JOURNEY[1].slugs.includes("directory-search"));
assert.ok(JOURNEY[2].slugs.includes("booking-outreach") && JOURNEY[2].slugs.includes("playlist-outreach"));
console.log("journey ok");
