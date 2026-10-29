import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const { resolveRouterRoute, normalizeRequestedModel, isPaidRouterTier } = await import("../lib/router-core");
const { getRouterCatalog, ROUTER_PUBLIC_MCP_TOOLS, ROUTER_ACCOUNT_MCP_TOOLS } = await import("../lib/router-catalog");
const { OPENROUTER_FREE_MODELS, GEMINI_FREE_MODELS, isFreeModel } = await import("../lib/model-router");
const { PUBLIC_TOOLS } = await import("../lib/mcp/public");
const { ARTISPRENEUR_MCP_TOOLS } = await import("../lib/mcp/registry");
const { DEFAULT_AGENT_MODEL } = await import("../lib/agent/model");
const { makeKey, parseKey } = await import("../lib/gpt/key");

const PAID_MODELS = ["openai/gpt-4o", "anthropic/claude-sonnet-4", DEFAULT_AGENT_MODEL, "openai/gpt-4o-mini", "xai/grok-4"];

test("free tier requesting a paid model is rejected, for every paid spelling", () => {
  for (const model of PAID_MODELS) {
    const d = resolveRouterRoute({ tier: "free", requestedModel: model, hasByok: false });
    assert.equal(d.ok, false, model);
    if (!d.ok) {
      assert.equal(d.status, 403, model);
      assert.equal(d.code, "paid_model_requires_paid_plan", model);
    }
  }
  // Unknown or missing tiers fail closed to free behavior.
  for (const tier of [null, undefined, "enterprise", ""]) {
    const d = resolveRouterRoute({ tier, requestedModel: "openai/gpt-4o", hasByok: false });
    assert.equal(d.ok, false, String(tier));
  }
});

test("paid tiers may request a paid model, and only paid tiers reach the gateway", () => {
  for (const tier of ["all_access", "label"]) {
    const d = resolveRouterRoute({ tier, requestedModel: "openai/gpt-4o", hasByok: false });
    assert.deepEqual(d, { ok: true, pool: "paid-gateway", modelId: "openai/gpt-4o" });
  }
  assert.equal(isPaidRouterTier("free"), false);
  assert.equal(isPaidRouterTier("all_access"), true);
  assert.equal(isPaidRouterTier("label"), true);
});

test("free allowlist is enforced through the router path, in every spelling", () => {
  for (const id of OPENROUTER_FREE_MODELS) {
    for (const spelling of [id, `openrouter/${id}`]) {
      const d = resolveRouterRoute({ tier: "free", requestedModel: spelling, hasByok: false });
      assert.equal(d.ok, true, spelling);
      if (d.ok && d.pool === "free-pool") {
        assert.equal(d.freeKind, "openrouter", spelling);
        assert.ok(d.modelId && isFreeModel(d.modelId), spelling);
      } else assert.fail(`expected free-pool for ${spelling}`);
    }
  }
  // A :free suffix alone is NOT enough: the id must be on the allowlist.
  for (const sneaky of ["openai/gpt-4o:free", "anthropic/claude-sonnet-4:free", "deepseek/deepseek-chat:free"]) {
    const d = resolveRouterRoute({ tier: "free", requestedModel: sneaky, hasByok: false });
    assert.equal(d.ok, false, sneaky);
  }
  // Gemini free models route to the free pool, bare or prefixed.
  for (const id of GEMINI_FREE_MODELS) {
    for (const spelling of [id, `google/${id}`]) {
      const d = resolveRouterRoute({ tier: "free", requestedModel: spelling, hasByok: false });
      assert.equal(d.ok, true, spelling);
      if (d.ok && d.pool === "free-pool") assert.equal(d.freeKind, "gemini", spelling);
      else assert.fail(`expected free-pool gemini for ${spelling}`);
    }
  }
  // Non-free Gemini spellings are paid models and rejected for free tiers.
  assert.equal(resolveRouterRoute({ tier: "free", requestedModel: "google/gemini-2.5-pro", hasByok: false }).ok, false);
});

test("auto routing never reaches the paid gateway, for any tier", () => {
  for (const tier of ["free", "all_access", "label"]) {
    for (const model of [null, undefined, "", "auto", "artispreneur/auto"]) {
      const d = resolveRouterRoute({ tier, requestedModel: model, hasByok: false });
      assert.equal(d.ok, true);
      if (d.ok) assert.equal(d.pool, "free-pool");
    }
  }
  assert.equal(normalizeRequestedModel(" auto "), null);
  assert.equal(normalizeRequestedModel("openai/gpt-4o"), "openai/gpt-4o");
});

test("BYOK wins over every pool and never reroutes onto Artispreneur keys", () => {
  const paid = resolveRouterRoute({ tier: "free", requestedModel: "openai/gpt-4o", hasByok: true, byokModelId: "gemini-2.5-flash" });
  assert.equal(paid.ok, true);
  if (paid.ok && paid.pool === "byok") {
    assert.equal(paid.modelId, "gemini-2.5-flash");
    assert.equal(paid.requestedModelIgnored, true);
  } else assert.fail("expected byok pool");
  const auto = resolveRouterRoute({ tier: "all_access", requestedModel: null, hasByok: true, byokModelId: "llama-3.3-70b-instruct:free" });
  assert.equal(auto.ok, true);
  if (auto.ok) assert.equal(auto.pool, "byok");
});

test("resources catalog data matches the model-router constants", () => {
  const catalog = getRouterCatalog();
  const ids = catalog.models.map((m) => m.id);
  assert.ok(ids.includes("auto"));
  for (const id of OPENROUTER_FREE_MODELS) {
    assert.ok(ids.includes(id), id);
    const entry = catalog.models.find((m) => m.id === id);
    assert.equal(entry?.pool, "free-pool", id);
    assert.equal(entry?.access, "free", id);
    assert.ok(isFreeModel(id), id);
  }
  for (const id of GEMINI_FREE_MODELS) {
    assert.ok(ids.includes(`google/${id}`), id);
  }
  const paid = catalog.models.filter((m) => m.pool === "paid-gateway");
  assert.deepEqual(paid.map((m) => m.id), [DEFAULT_AGENT_MODEL]);
  assert.equal(paid[0].access, "paid tiers only");
  assert.equal(catalog.freeDailyMessages, 20);
  // No catalog model outside the free pool may carry a free access label.
  for (const m of catalog.models) {
    if (m.access === "free") assert.equal(m.pool, "free-pool", m.id);
  }
});

test("catalog tools match the existing MCP surfaces, no forked tool names", () => {
  assert.deepEqual(
    ROUTER_PUBLIC_MCP_TOOLS.map((t) => t.name),
    PUBLIC_TOOLS.map((t) => t.name),
  );
  assert.deepEqual(
    ROUTER_ACCOUNT_MCP_TOOLS.map((t) => t.name),
    ARTISPRENEUR_MCP_TOOLS.map((t) => t.name),
  );
});

test("router endpoint source keeps the guarantees: decision gate before the gateway", () => {
  const src = readFileSync(new URL("../app/api/router/v1/chat/completions/route.ts", import.meta.url), "utf8");
  // The endpoint never touches the gateway key directly; paidModel is the
  // only gateway constructor and it sits behind the decision.
  assert.doesNotMatch(src, /AI_GATEWAY_API_KEY/);
  assert.ok(src.indexOf("resolveRouterRoute({") < src.indexOf("paidModel("), "decision must precede paidModel");
  assert.match(src, /isFreeModel\(decision\.modelId\)/);
  // No anonymous path: auth runs before the body is routed.
  assert.ok(src.indexOf("await authenticate(req)") < src.indexOf("resolveRouterRoute({"));
});

test("connection keys the router accepts round-trip and revoke by epoch", () => {
  const secret = "test-secret-not-real";
  const user = "11111111-1111-4111-8111-111111111111";
  const key = makeKey(secret, user, "0123456789abcdef");
  assert.deepEqual(parseKey(secret, key), { userId: user, epoch: "0123456789abcdef" });
  // A key minted under an older epoch is a different key: rotating the
  // epoch on the user (the existing /api/gpt/key revoke) kills it.
  assert.equal(parseKey(secret, makeKey(secret, user, "fedcba9876543210"))?.epoch, "fedcba9876543210");
  assert.equal(parseKey("wrong-secret", key), null);
});
