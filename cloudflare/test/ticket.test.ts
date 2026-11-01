import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_TICKET_TTL_SECONDS, hashArtistId, signTicket, verifyTicket, type TicketExpectation, type TicketPayload } from "../src/core/ticket";

const SECRET = "test-secret";
const NOW = 1_800_000_000;
const payload = (over: Partial<TicketPayload> = {}): TicketPayload => ({
  agent: "booking-manager", artistId: "artist-1", scope: "run", subject: "booking-outreach", exp: NOW + 60, nonce: "n1", ...over,
});
const want: TicketExpectation = { agent: "booking-manager", scope: "run", subject: "booking-outreach", nowSeconds: NOW };

test("a valid ticket verifies and returns its payload", async () => {
  const res = await verifyTicket(SECRET, await signTicket(SECRET, payload()), want);
  assert.equal(res.ok, true);
  if (res.ok) assert.equal(res.payload.artistId, "artist-1");
});

test("every way a ticket can be wrong is refused", async () => {
  const good = await signTicket(SECRET, payload());
  const cases: [string, string | null, string, TicketExpectation][] = [
    ["missing", null, SECRET, want],
    ["malformed", "garbage", SECRET, want],
    ["bad_signature", good, "other-secret", want],
    ["bad_signature", good, "", want],
    ["expired", await signTicket(SECRET, payload({ exp: NOW - 1 })), SECRET, want],
    ["ttl_too_long", await signTicket(SECRET, payload({ exp: NOW + MAX_TICKET_TTL_SECONDS + 1 })), SECRET, want],
    ["wrong_agent", good, SECRET, { ...want, agent: "pr-manager" }],
    ["wrong_scope", good, SECRET, { ...want, scope: "approve" }],
    ["wrong_subject", good, SECRET, { ...want, subject: "directory-search" }],
  ];
  for (const [reason, ticket, secret, expectation] of cases) {
    const res = await verifyTicket(secret, ticket, expectation);
    assert.equal(res.ok, false, reason);
    if (!res.ok) assert.equal(res.reason, reason);
  }
});

test("a tampered payload does not verify", async () => {
  const [v, body, sig] = (await signTicket(SECRET, payload())).split(".");
  const forged = Buffer.from(JSON.stringify(payload({ artistId: "someone-else" }))).toString("base64url");
  assert.equal((await verifyTicket(SECRET, `${v}.${forged}.${sig}`, want)).ok, false);
  assert.equal((await verifyTicket(SECRET, `${v}.${body}.${sig}`, want)).ok, true);
});

test("artist ids are hashed for telemetry: stable, short, not reversible by inspection", async () => {
  const a = await hashArtistId("artist-1");
  assert.equal(a, await hashArtistId("artist-1"));
  assert.notEqual(a, await hashArtistId("artist-2"));
  assert.match(a, /^[0-9a-f]{16}$/);
  assert.ok(!a.includes("artist"));
});
