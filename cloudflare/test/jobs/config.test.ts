import test from "node:test";
import assert from "node:assert/strict";
import { houseJobModelConfig, jobModelConfig } from "../../src/jobs/model-config";
import { jobsSecret } from "../../src/jobs/secret";
import { isJobsPath } from "../../src/jobs/paths";

test("jobs use the same gateway settings as ticketed runs: Vercel", () => {
  assert.equal(jobModelConfig({ MODEL_PROVIDER: "vercel" }), null, "no key, no config (fails closed)");
  const c = jobModelConfig({ MODEL_PROVIDER: "vercel", AI_GATEWAY_API_KEY: "k" })!;
  assert.equal(c.baseUrl, "https://ai-gateway.vercel.sh/v1");
  assert.equal(c.apiKey, "k");
  assert.equal(jobModelConfig({ MODEL_PROVIDER: "vercel", AI_GATEWAY_API_KEY: "k", MODEL_BASE_URL: "https://gw.example/v1/" })!.baseUrl, "https://gw.example/v1");
});

test("jobs use the same gateway settings as ticketed runs: Cloudflare AI Gateway", () => {
  assert.equal(jobModelConfig({ CF_ACCOUNT_ID: "a", AI_GATEWAY_ID: "g" }), null);
  const c = jobModelConfig({ CF_ACCOUNT_ID: "acct", AI_GATEWAY_ID: "gw", CF_AIG_TOKEN: "tok" })!;
  assert.equal(c.baseUrl, "https://gateway.ai.cloudflare.com/v1/acct/gw/compat");
  assert.equal(c.headers?.["cf-aig-authorization"], "Bearer tok");
  assert.equal(c.headers?.["cf-aig-skip-cache"], "true");
});

test("job signing secret: dedicated secret wins, else the ticket secret, else none", () => {
  assert.equal(jobsSecret({ AGENTS_TICKET_SECRET: "t" }), "t");
  assert.equal(jobsSecret({ AGENTS_TICKET_SECRET: "t", AGENTS_SHARED_SECRET: "s" }), "s");
  assert.equal(jobsSecret({ AGENTS_TICKET_SECRET: "" }), "");
});

test("only /jobs and /jobs/* are job routes", () => {
  assert.equal(isJobsPath("/jobs"), true);
  assert.equal(isJobsPath("/jobs/job_abc"), true);
  assert.equal(isJobsPath("/jobsx"), false);
  assert.equal(isJobsPath("/v1/agents/artist-bio/runs"), false);
});

test("jobs: own endpoint and house pool configs fail closed and use their own keys", () => {
  assert.equal(jobModelConfig({ MODEL_PROVIDER: "ollama", MODEL_BASE_URL: "https://vm.example/v1" }), null);
  const own = jobModelConfig({ MODEL_PROVIDER: "ollama", MODEL_BASE_URL: "https://vm.example/v1/", MODEL_API_KEY: "k" })!;
  assert.equal(own.baseUrl, "https://vm.example/v1");
  assert.equal(own.apiKey, "k");
  assert.equal(houseJobModelConfig({ HOUSE_MODEL_BASE_URL: "https://vm.example/v1", HOUSE_MODEL: "m" }), null);
  const house = houseJobModelConfig({ HOUSE_MODEL_BASE_URL: "https://vm.example/v1/", HOUSE_MODEL_API_KEY: "hk", HOUSE_MODEL: "m", AI_GATEWAY_API_KEY: "gk" })!;
  assert.equal(house.baseUrl, "https://vm.example/v1");
  assert.equal(house.apiKey, "hk");
});

test("jobs: house pool on the main gateway when it has no URL of its own", () => {
  const cfg = houseJobModelConfig({ MODEL_PROVIDER: "vercel", AI_GATEWAY_API_KEY: "gk", HOUSE_MODEL: "anthropic/claude-haiku-5.5" })!;
  assert.equal(cfg.baseUrl, "https://ai-gateway.vercel.sh/v1");
  assert.equal(cfg.apiKey, "gk");
});

test("jobs: house pool carries reasoning off when asked", () => {
  const cfg = houseJobModelConfig({ MODEL_PROVIDER: "vercel", AI_GATEWAY_API_KEY: "gk", HOUSE_MODEL: "m", HOUSE_MODEL_REASONING: "off" })!;
  assert.deepEqual(cfg.extraBody, { reasoning: { enabled: false } });
});
