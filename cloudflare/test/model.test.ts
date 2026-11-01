import { test } from "node:test";
import assert from "node:assert/strict";
import { ModelError, createGatewayClient } from "../src/core/model";

const req = { model: "anthropic/claude-sonnet-5-5", system: "SYS", user: "USER", metadata: { agent: "a", skill: "s", run_id: "r" } };
const cfg = { accountId: "acct", gatewayId: "gw", token: "tok" };

test("posts to the gateway's OpenAI-compatible endpoint with auth, metadata and no caching", async () => {
  let seen: { url: string; init: RequestInit } | null = null;
  const client = createGatewayClient({
    ...cfg,
    fetchImpl: (async (url: string, init: RequestInit) => {
      seen = { url, init };
      return new Response(JSON.stringify({ choices: [{ message: { content: "hello" } }], usage: { prompt_tokens: 5, completion_tokens: 6 } }));
    }) as unknown as typeof fetch,
  });
  const out = await client(req);
  assert.deepEqual(out, { text: "hello", promptTokens: 5, completionTokens: 6 });
  assert.equal(seen!.url, "https://gateway.ai.cloudflare.com/v1/acct/gw/compat/chat/completions");
  const h = seen!.init.headers as Record<string, string>;
  assert.equal(h["cf-aig-authorization"], "Bearer tok");
  assert.equal(h["cf-aig-skip-cache"], "true");
  assert.deepEqual(JSON.parse(h["cf-aig-metadata"]), req.metadata);
  const body = JSON.parse(String(seen!.init.body));
  assert.equal(body.model, req.model);
  assert.deepEqual(body.messages.map((m: { role: string }) => m.role), ["system", "user"]);
});

test("errors are mapped to safe codes that never include the response body", async () => {
  const mk = (res: () => Promise<Response>) => createGatewayClient({ ...cfg, fetchImpl: res as unknown as typeof fetch });
  await assert.rejects(mk(async () => new Response("secret upstream detail", { status: 500 }))(req), (e: ModelError) => e.code === "model_http_error" && e.status === 500 && !e.message.includes("secret"));
  await assert.rejects(mk(async () => new Response(JSON.stringify({ choices: [{ message: { content: "  " } }] })))(req), (e: ModelError) => e.code === "model_bad_response");
  await assert.rejects(mk(async () => new Response("not json"))(req), (e: ModelError) => e.code === "model_http_error");
  await assert.rejects(mk(async () => { throw new TypeError("network"); })(req), (e: ModelError) => e.code === "model_http_error");
});

test("a hung gateway times out instead of holding the request", async () => {
  const client = createGatewayClient({
    ...cfg, timeoutMs: 20,
    fetchImpl: ((_u: string, init: RequestInit) => new Promise((_res, rej) => {
      init.signal!.addEventListener("abort", () => rej(Object.assign(new Error("aborted"), { name: "AbortError" })));
    })) as unknown as typeof fetch,
  });
  await assert.rejects(client(req), (e: ModelError) => e.code === "model_timeout");
});
