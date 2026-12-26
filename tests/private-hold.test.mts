import test from "node:test";
import assert from "node:assert/strict";
import { holdsPrivateInput, looksLikeContract, sharedPrivateHoldOn } from "../lib/ai/private-hold";

const contract = "This Performance Agreement is made between the parties. WHEREAS the Venue wishes to book the Artist, the parties hereby agree. 1.1 The Artist shall perform two sets. 2.1 Royalties from any recording shall be split equally. This clause and the governing law of Illinois apply to the term of this agreement. ".repeat(2);

test("uploads and pasted contracts are held; ordinary questions are not", () => {
  assert.equal(holdsPrivateInput([{ content: "read this", attachmentIds: ["a"] }]), true);
  assert.equal(looksLikeContract(contract), true);
  assert.equal(holdsPrivateInput([{ content: "What is a split sheet and do I need an agreement for it?" }]), false);
  assert.equal(holdsPrivateInput([{ content: "Help me plan a release. ".repeat(40) }]), false);
});

test("the hold is on unless switched off", () => {
  assert.equal(sharedPrivateHoldOn({}), true);
  assert.equal(sharedPrivateHoldOn({ SHARED_PRIVATE_HOLD: "off" }), false);
});

test("contract AI never builds a shared-model runner while the hold is on", async () => {
  const { gatewayRunner } = await import("../lib/contracts/agent");
  delete process.env.SHARED_PRIVATE_HOLD;
  process.env.AI_GATEWAY_API_KEY = "test-only";
  await assert.rejects(gatewayRunner(), /paused on shared AI/);
});
