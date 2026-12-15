/**
 * lib/agent/page-reader.ts: direct read first, then Firecrawl, then Apify,
 * only with keys set, never inventing text, never leaking a key. Offline: a
 * fake fetcher stands in for the network.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readPage, MIN_READABLE_CHARS } from "../lib/agent/page-reader";
import { automationStatus, AUTOMATION_PROVIDERS } from "../lib/automation/providers";
import type { SearchFetcher } from "../lib/agent/web-search";

const LONG = "Official page text. ".repeat(40);
const reply = (status: number, body: unknown) => ({ status, body: Buffer.from(typeof body === "string" ? body : JSON.stringify(body)) });

function fake(routes: Record<string, (url: string, o: Parameters<SearchFetcher>[1]) => { status: number; body: Buffer }>) {
  const calls: Array<{ host: string; url: string; headers: Record<string, string>; body?: string }> = [];
  const fetcher: SearchFetcher = async (url, o) => {
    const host = new URL(url).hostname;
    calls.push({ host, url, headers: o.headers ?? {}, body: o.body });
    const route = routes[host];
    if (!route) throw new Error("offline");
    return route(url, o);
  };
  return { fetcher, calls };
}

test("a readable direct page costs nothing: no paid provider is called", async () => {
  const { fetcher, calls } = fake({ "www.irs.gov": () => reply(200, `<p>${LONG}</p>`) });
  const r = await readPage("https://www.irs.gov/x", { fetcher, env: { FIRECRAWL_API_KEY: "fc-test", APIFY_TOKEN: "apify-test" } });
  assert.equal(r.ok, true);
  assert.equal(r.ok && r.via, "direct");
  assert.deepEqual(calls.map((c) => c.host), ["www.irs.gov"]);
});

test("a blocked page falls back to Firecrawl with the key in a header, not the URL", async () => {
  const { fetcher, calls } = fake({
    "www.irs.gov": () => reply(403, "Access Denied"),
    "api.firecrawl.dev": () => reply(200, { success: true, data: { markdown: LONG } }),
  });
  const r = await readPage("https://www.irs.gov/x", { fetcher, env: { FIRECRAWL_API_KEY: "fc-secret" } });
  assert.equal(r.ok && r.via, "firecrawl");
  const fc = calls.find((c) => c.host === "api.firecrawl.dev")!;
  assert.equal(fc.headers.Authorization, "Bearer fc-secret");
  assert.ok(!fc.url.includes("fc-secret"));
  assert.equal(JSON.parse(fc.body!).url, "https://www.irs.gov/x");
  assert.ok(!JSON.stringify(r).includes("fc-secret"), "the key is never returned");
});

test("a script-rendered (nearly empty) page falls through to Apify when Firecrawl fails", async () => {
  const { fetcher } = fake({
    "www.bmi.com": () => reply(200, "<div id=root></div>"),
    "api.firecrawl.dev": () => reply(500, "boom"),
    "api.apify.com": () => reply(201, [{ markdown: LONG }]),
  });
  const r = await readPage("https://www.bmi.com/join", { fetcher, env: { FIRECRAWL_API_KEY: "k", APIFY_TOKEN: "t" } });
  assert.equal(r.ok && r.via, "apify");
  assert.deepEqual(r.attempts.map((a) => `${a.provider}:${a.outcome}`), ["direct:failed", "firecrawl:failed", "apify:ok"]);
  assert.ok(MIN_READABLE_CHARS > 100);
});

test("with no keys and a blocked page: honest failure plus setup steps, never invented text", async () => {
  const { fetcher } = fake({ "www.irs.gov": () => reply(403, "Access Denied") });
  const r = await readPage("https://www.irs.gov/x", { fetcher, env: {} });
  assert.equal(r.ok, false);
  assert.ok(!r.ok && r.setup.some((s) => s.includes("FIRECRAWL_API_KEY")) && r.setup.some((s) => s.includes("APIFY_TOKEN")));
  assert.ok(!("text" in r));
});

test("an allowed-host rule applies before any provider is called", async () => {
  const { fetcher, calls } = fake({});
  const r = await readPage("https://evil.example/irs", { fetcher, env: { FIRECRAWL_API_KEY: "k" }, allowedHost: (h) => h === "www.irs.gov" });
  assert.equal(r.ok, false);
  assert.equal(calls.length, 0);
  assert.equal((await readPage("http://www.irs.gov/x", { fetcher, env: {} })).ok, false, "plain http is refused");
});

test("provider status is booleans only and every keyed provider says where to get its key", () => {
  const s = automationStatus({ FIRECRAWL_API_KEY: "fc-secret", APIFY_TOKEN: "  " });
  assert.equal(s.find((p) => p.id === "firecrawl")!.configured, true);
  assert.equal(s.find((p) => p.id === "apify")!.configured, false, "whitespace is not a key");
  assert.ok(!JSON.stringify(s).includes("fc-secret"));
  for (const p of AUTOMATION_PROVIDERS) {
    if (p.envVar) assert.ok(p.getKeyUrl?.startsWith("https://"), p.id);
    assert.ok(p.steps.length >= 2, p.id);
  }
});
