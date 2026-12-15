import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
const id = '11111111-1111-4111-8111-111111111111';
let signedIn = true, keyStoreFails = false, contextReads = 0;
mock.module('../lib/supabase/server.ts', { namedExports: {
  getRequestUser: async () => signedIn ? { id } : null,
  createServiceClient: () => { contextReads++; throw new Error('fixture: account storage read not permitted'); },
  isSupabaseConfigured: () => true,
} });
mock.module('../lib/rate-limit.ts', { namedExports: { checkEndpointRateLimit: async () => ({ allowed: true }) }});
mock.module('../lib/ai/user-key.ts', { namedExports: { getUserKey: async () => { if (keyStoreFails) throw new Error('fixture'); return null; }}});
const byok = await import('../lib/byok.ts');
mock.module('../lib/byok.ts', { namedExports: { ...byok, getPreferredByokKey: async () => null } });
const { POST } = await import('../app/api/chat/route.ts');

test('shared chat and anonymous trial stop before context reads or outbound transport, even with a configured shared provider', async () => {
  const saved = globalThis.fetch;
  const prior = process.env.OPENROUTER_API_KEY;
  process.env.OPENROUTER_API_KEY = 'not-a-real-key';
  let outbound = 0;
  globalThis.fetch = async () => { outbound++; throw new Error('fixture: no outbound fetch'); };
  const run = (body: object) => POST(new NextRequest('http://localhost/api/chat', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:'Fictional privacy QA artist only'}],...body})}));
  try {
    const request = await run({});
    assert.equal(request.status,503);
    assert.equal((await request.json()).code,'SHARED_MODEL_PRIVACY_HOLD');
    keyStoreFails = true;
    assert.equal((await run({})).status,503);
    signedIn = false;
    const trial = await run({anonTrial:true});
    assert.equal(trial.status,503);
    assert.equal((await trial.json()).code,'SHARED_MODEL_PRIVACY_HOLD');
    assert.equal((await run({})).status,401);
    assert.equal(contextReads,0);
    assert.equal(outbound,0);
  } finally {
    globalThis.fetch = saved;
    if (prior === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = prior;
  }
});
