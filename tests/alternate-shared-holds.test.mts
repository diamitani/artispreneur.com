import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
let reads = 0, authenticated = true;
const id = '11111111-1111-4111-8111-111111111111';
const refuse = () => { reads++; throw new Error('Unexpected fixture storage call'); };
mock.module('../lib/supabase/server.ts', { namedExports: {
  getRequestUser: async () => authenticated ? { id } : null,
  createServiceClient: refuse, createServerAuthClient: refuse,
  isSupabaseConfigured: () => true,
} });
mock.module('../lib/rate-limit.ts', { namedExports: { checkEndpointRateLimit: async () => ({ allowed: true }) } });
mock.module('../lib/vault/api.ts', { namedExports: { requireVaultUser: async () => ({ user: {id}, sb: new Proxy({}, { get:refuse }) }) } });
const { POST: analyze } = await import('../app/api/vault/contracts/analyze/route.ts');
const { POST: generate } = await import('../app/api/vault/contracts/generate/route.ts');
const { POST: draft } = await import('../app/api/vault/contracts/[id]/draft/route.ts');
const { POST: jobTool } = await import('../app/api/agent-jobs/tools/route.ts');
const { POST: directRun } = await import('../app/api/artie/run/route.ts');

test('alternate holds do not load or forward any synthetic artist content', async () => {
  const savedFetch = globalThis.fetch;
  let network = 0;
  globalThis.fetch = async () => { network++; throw new Error('fixture blocks network'); };
  try {
    const attempt = new NextRequest('http://localhost/api/artie/run', { method:'POST', body:JSON.stringify({message:'Fictional artist privacy test'}) });
    for (const call of [analyze, generate, draft, () => directRun(attempt)]) {
      const response = await call();
      assert.equal(response.status, 503);
      assert.equal(response.headers.get('cache-control'),'no-store');
      assert.equal((await response.json()).code,'SHARED_MODEL_PRIVACY_HOLD');
    }
    assert.equal((await jobTool()).status,423);
    authenticated = false;
    assert.equal((await directRun(new NextRequest('http://localhost/api/artie/run', {method:'POST'}))).status,401);
    assert.equal(reads,0);
    assert.equal(network,0);
  } finally { globalThis.fetch = savedFetch; }
});
