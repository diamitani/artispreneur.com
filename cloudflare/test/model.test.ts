import { test } from "node:test";
import assert from "node:assert/strict";
import { ModelError, createGatewayClient, createVercelGatewayClient, modelClientFromEnv, modelConfigured, modelProvider } from "../src/core/model";

const req = { model: "openai/gpt-4.1-mini", system: "SYS", user: "USER", metadata: { agent: "a", skill: "s", run_id: "r" } };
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

test("Vercel AI Gateway: OpenAI-compatible endpoint with bearer auth and no Cloudflare headers", async () => {
  let seen: { url: string; init: RequestInit } | null = null;
  const client = createVercelGatewayClient({
    apiKey: "vk",
    fetchImpl: (async (url: string, init: RequestInit) => {
      seen = { url, init };
      return new Response(JSON.stringify({ choices: [{ message: { content: "hi" } }], usage: { prompt_tokens: 1, completion_tokens: 2 } }));
    }) as unknown as typeof fetch,
  });
  assert.deepEqual(await client(req), { text: "hi", promptTokens: 1, completionTokens: 2 });
  assert.equal(seen!.url, "https://ai-gateway.vercel.sh/v1/chat/completions");
  const h = seen!.init.headers as Record<string, string>;
  assert.equal(h.authorization, "Bearer vk");
  assert.equal(h["cf-aig-authorization"], undefined);
  assert.equal(h["cf-aig-metadata"], undefined, "no metadata leaves for a third-party gateway");
  assert.equal(JSON.parse(String(seen!.init.body)).model, req.model);
});

test("provider selection from env: vercel needs its key, cloudflare stays the default", async () => {
  assert.equal(modelProvider({}), "cloudflare");
  assert.equal(modelProvider({ MODEL_PROVIDER: "Vercel" }), "vercel");
  assert.equal(modelConfigured({ MODEL_PROVIDER: "vercel" }), false);
  assert.equal(modelConfigured({ MODEL_PROVIDER: "vercel", AI_GATEWAY_API_KEY: "k" }), true);
  assert.equal(modelConfigured({ MODEL_PROVIDER: "vercel", CF_AIG_TOKEN: "t", CF_ACCOUNT_ID: "a", AI_GATEWAY_ID: "g" }), false);
  assert.equal(modelConfigured({ CF_AIG_TOKEN: "t", CF_ACCOUNT_ID: "a", AI_GATEWAY_ID: "g" }), true);
  const urls: string[] = [];
  const f = (async (url: string) => { urls.push(url); return new Response(JSON.stringify({ choices: [{ message: { content: "x" } }] })); }) as unknown as typeof fetch;
  await modelClientFromEnv({ MODEL_PROVIDER: "vercel", AI_GATEWAY_API_KEY: "k", MODEL_BASE_URL: "https://gw.example/v1/" }, { fetchImpl: f })(req);
  await modelClientFromEnv({ CF_AIG_TOKEN: "t", CF_ACCOUNT_ID: "a", AI_GATEWAY_ID: "g" }, { fetchImpl: f })(req);
  assert.deepEqual(urls, ["https://gw.example/v1/chat/completions", "https://gateway.ai.cloudflare.com/v1/a/g/compat/chat/completions"]);
});
