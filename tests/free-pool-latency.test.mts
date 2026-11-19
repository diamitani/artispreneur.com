import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
let probes = 0;
let fail = false;
mock.module('ai', { namedExports: { generateText: async (opts: { maxRetries: number; prompt: string }) => { probes++; assert.equal(opts.maxRetries, 0); assert.equal(opts.prompt, 'Reply with: ok'); if (fail) throw new Error('down'); await new Promise(r => setTimeout(r, 5)); return { text: 'ok' }; } } });
mock.module('@ai-sdk/google', { namedExports: { createGoogleGenerativeAI: () => (id: string) => ({ id }) } });
mock.module('@ai-sdk/openai', { namedExports: { createOpenAI: () => ({ chat: (id: string) => ({ id }) }) } });
process.env.OPENROUTER_API_KEY = 'test'; delete process.env.GOOGLE_GENERATIVE_AI_API_KEY; delete process.env.GEMINI_API_KEY;
const { resolveFreePoolRoute, invalidateFreePoolRoute } = await import('../lib/ai/free-pool.ts');
test('reuses provider-health result, not artist content, and shares concurrent probes', async () => {
  const [a, b] = await Promise.all([resolveFreePoolRoute('standard'), resolveFreePoolRoute('standard')]); assert.ok(a); assert.equal(a, b); assert.equal(probes, 1);
  assert.equal(await resolveFreePoolRoute('standard'), a); assert.equal(probes, 1);
  invalidateFreePoolRoute(a!.modelId); await resolveFreePoolRoute('standard'); assert.equal(probes, 2);
});
test('key rotation forces a fresh probe; failures never lead to paid model', async () => {
  process.env.OPENROUTER_API_KEY = 'rotated'; await resolveFreePoolRoute('standard'); assert.equal(probes, 3);
  fail = true;
  const noRoute = await resolveFreePoolRoute('complex'); assert.equal(noRoute, null); assert.equal(probes, 7);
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
});
