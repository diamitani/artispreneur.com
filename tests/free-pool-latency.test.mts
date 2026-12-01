import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
let probes = 0;
let fail = false;
mock.module('ai', { namedExports: { generateText: async (opts: { maxRetries: number; prompt: string }) => { probes++; assert.equal(opts.maxRetries, 0); assert.equal(opts.prompt, 'Reply with: ok'); if (fail) throw new Error('down'); await new Promise(r => setTimeout(r, 5)); return { text: 'ok' }; } } });
mock.module('@ai-sdk/google', { namedExports: { createGoogleGenerativeAI: () => (id: string) => ({ id }) } });
mock.module('@ai-sdk/openai', { namedExports: { createOpenAI: () => ({ chat: (id: string) => ({ id }) }) } });
process.env.OPENROUTER_API_KEY = 'test'; delete process.env.GOOGLE_GENERATIVE_AI_API_KEY; delete process.env.GEMINI_API_KEY;
const { resolveFreePoolRoute, resolveFreePoolCandidates, invalidateFreePoolRoute } = await import('../lib/ai/free-pool.ts');
test('reuses provider-health result, not artist content, and shares concurrent probes', async () => {
  const [a, b] = await Promise.all([resolveFreePoolRoute('standard'), resolveFreePoolRoute('standard')]); assert.ok(a); assert.equal(a, b); assert.equal(probes, 1);
  assert.equal(await resolveFreePoolRoute('standard'), a); assert.equal(probes, 1);
  invalidateFreePoolRoute(a!.modelId); await resolveFreePoolRoute('standard'); assert.equal(probes, 2);
});
test('key rotation forces a fresh probe; failures never lead to paid model', async () => {
  process.env.OPENROUTER_API_KEY = 'rotated'; await resolveFreePoolRoute('standard'); assert.equal(probes, 3);
  fail = true;
  const { openRouterFreeCandidatesFor } = await import('../lib/model-router.ts');
  const noRoute = await resolveFreePoolRoute('complex'); assert.equal(noRoute, null);
  // Every allowlisted complex candidate gets exactly one failed probe.
  assert.equal(probes, 3 + openRouterFreeCandidatesFor('complex').length);
});
test('personal Google env key never makes a shared Gemini route', async () => {
  const { geminiFreeKey, getFreePoolRoute, freePoolConfigured } = await import('../lib/ai/free-pool.ts');
  process.env.GEMINI_API_KEY = 'personal-test-only';
  process.env.GOOGLE_GENERATIVE_AI_API_KEY = 'personal-test-only';
  delete process.env.OPENROUTER_API_KEY;
  assert.equal(geminiFreeKey(), null);
  assert.equal(freePoolConfigured(), false);
  assert.equal(getFreePoolRoute('standard'), null);
  assert.equal(await resolveFreePoolRoute('standard'), null);
  assert.deepEqual(await resolveFreePoolCandidates('standard'), []);
});

test('resolveFreePoolCandidates returns primary plus distinct allowlisted :free fallback only', async () => {
  fail = false;
  process.env.OPENROUTER_API_KEY = 'fallback-key';
  const routes = await resolveFreePoolCandidates('standard', 2);
  assert.equal(routes.length, 2);
  assert.notEqual(routes[0].modelId, routes[1].modelId);
  for (const r of routes) {
    assert.equal(r.provider, 'openrouter-free');
    assert.ok(r.modelId.endsWith(':free'), r.modelId);
  }
});
