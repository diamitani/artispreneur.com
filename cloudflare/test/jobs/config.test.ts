import test from "node:test";
import assert from "node:assert/strict";
import { jobModelConfig } from "../../src/jobs/model-config";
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
