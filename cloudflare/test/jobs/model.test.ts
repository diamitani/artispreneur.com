import test from "node:test";
import assert from "node:assert/strict";
import { callChatCompletions, ModelHttpError } from "../../src/jobs/model";

test("sends an OpenAI-compatible request and parses text, tool calls, usage and the generation id", async () => {
  let sent: { url: string; init: RequestInit } | null = null;
  const fetchImpl = (async (url: string, init: RequestInit) => {
    sent = { url, init };
    return new Response(JSON.stringify({
      id: "gen_abc",
      choices: [{ finish_reason: "tool_calls", message: { content: "Working", tool_calls: [{ id: "t1", type: "function", function: { name: "create_file", arguments: "{\"format\":\"pdf\"}" } }] } }],
      usage: { prompt_tokens: 120, completion_tokens: 30 },
    }), { status: 200 });
  }) as unknown as typeof fetch;
  const r = await callChatCompletions({ baseUrl: "https://ai-gateway.vercel.sh/v1/", apiKey: "k", headers: { "cf-aig-authorization": "Bearer t" }, fetchImpl }, {
    model: "openai/gpt-4o-mini",
    messages: [{ role: "user", content: "hi" }],
    tools: [{ name: "create_file", description: "d", parameters: { type: "object" }, runs: "app" }],
    maxOutputTokens: 500,
  });
  assert.equal(sent!.url, "https://ai-gateway.vercel.sh/v1/chat/completions");
  const headers = sent!.init.headers as Record<string, string>;
  assert.equal(headers.Authorization, "Bearer k");
  assert.equal(headers["cf-aig-authorization"], "Bearer t");
  const body = JSON.parse(String(sent!.init.body));
  assert.equal(body.max_tokens, 500);
  assert.deepEqual(body.tools[0], { type: "function", function: { name: "create_file", description: "d", parameters: { type: "object" } } });
  assert.deepEqual(r, {
    text: "Working",
    toolCalls: [{ id: "t1", name: "create_file", arguments: "{\"format\":\"pdf\"}" }],
    finishReason: "tool_calls",
    usage: { inputTokens: 120, outputTokens: 30 },
    generationId: "gen_abc",
  });
});

test("no tools → no tools field; non-gateway ids are not treated as generation ids", async () => {
  let body: Record<string, unknown> = {};
  const fetchImpl = (async (_u: string, init: RequestInit) => {
    body = JSON.parse(String(init.body));
    return new Response(JSON.stringify({ id: "chatcmpl-1", choices: [{ message: { content: "ok" } }] }), { status: 200 });
  }) as unknown as typeof fetch;
  const r = await callChatCompletions({ baseUrl: "https://x/v1", apiKey: "k", fetchImpl }, { model: "m", messages: [], tools: [], maxOutputTokens: 256 });
  assert.equal("tools" in body, false);
  assert.equal(r.generationId, undefined);
  assert.deepEqual(r.usage, { inputTokens: 0, outputTokens: 0 });
});

test("HTTP errors carry whether a retry can help", async () => {
  const mk = (status: number) => (async () => new Response(JSON.stringify({ error: { message: "nope" } }), { status })) as unknown as typeof fetch;
  for (const [status, retryable] of [[400, false], [401, false], [429, true], [500, true], [503, true]] as const) {
    await assert.rejects(
      callChatCompletions({ baseUrl: "https://x", apiKey: "k", fetchImpl: mk(status) }, { model: "m", messages: [], tools: [], maxOutputTokens: 256 }),
      (err: unknown) => err instanceof ModelHttpError && err.status === status && err.retryable === retryable && /nope/.test(err.message),
    );
  }
});
