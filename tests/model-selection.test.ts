import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHAT_MODELS, configuredChatModels, selectedChatModel } from "../lib/agent/model-selection";

test("Auto is the default, never an arbitrary provider string", () => {
  assert.equal(selectedChatModel(undefined), null);
  assert.equal(selectedChatModel("auto"), null);
  assert.throws(() => selectedChatModel("attacker/expensive-model"));
  assert.throws(() => selectedChatModel({ id: CHAT_MODELS[0].id }));
  assert.equal(selectedChatModel(CHAT_MODELS[0].id), CHAT_MODELS[0].id);
});

test("Manual paid choices need an explicit server allowlist", () => {
  assert.deepEqual(configuredChatModels(""), []);
  assert.deepEqual(configuredChatModels("unknown/model"), []);
  assert.equal(configuredChatModels(` ${CHAT_MODELS[0].id},unknown/model,${CHAT_MODELS[0].id}`).length, 1);
});

test("Selection validates before a paid reservation and never overrides BYOK", () => {
  const source = readFileSync("app/api/chat/route.ts", "utf8");
  assert.ok(source.indexOf("selectedChatModel(body.modelId)") < source.indexOf("await reservePaidAi(user.id"));
  assert.match(source, /selectedModel && \(hasOwnKey \|\| !creditsEnabled\(\)/);
  // Comped accounts are pinned to the low-cost comp model; everyone else
  // keeps the manual selection or the agent default.
  assert.match(source, /modelId = comp \? compModelId\(\) : selectedModel \?\? agentModelId\(\)/);
  assert.match(source, /!isFreeTier && !selectedModel/);
});

test("Disabled credits display unavailable, not a fabricated zero balance", () => {
  const source = readFileSync("components/settings/CreditsCard.tsx", "utf8");
  assert.match(source, /Credit purchases are not enabled yet/);
  assert.doesNotMatch(source, /if \(!data\?\.enabled\) return null/);
});
