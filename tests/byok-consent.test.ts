import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeByokConsent, encodeByokConsent, restrictedGemini, RESTRICTED_GEMINI_SYSTEM } from '../lib/ai/byok-consent';
test('old Gemini keys default restricted; full context requires a versioned explicit choice', () => {
 assert.deepEqual(decodeByokConsent('synthetic-test-key'), { key: 'synthetic-test-key', contextMode: 'restricted' });
 assert.equal(restrictedGemini({ provider:'google' }), true);
 assert.equal(restrictedGemini({ provider:'gemini', ...decodeByokConsent(encodeByokConsent('synthetic-test-key','paid-private')) }), false);
 assert.equal(restrictedGemini({ provider:'gemini', contextMode:'restricted' }), true);
 assert.throws(()=>decodeByokConsent('{"format":"wrong"}'));
});
test('restricted chat excludes history/uploads/account tools and fails closed on key-read failure', () => {
 const route = readFileSync('app/api/chat/route.ts','utf8');
 assert.match(route,/cleanMessages.filter\(m => m.role === "user"\).slice\(-1\)/);
 assert.match(route,/restrictedByok && messages.some\(m => m.attachmentIds/);
 assert.match(route,/if \(restrictedByok\) system = RESTRICTED_GEMINI_SYSTEM/);
 assert.match(route,/restrictedByok \? \{ web_search: publicTools.web_search, fetch_web_page: publicTools.fetch_web_page \}/);
 assert.match(route,/No fallback model was called/);
 assert.doesNotMatch(route,/catch \{ byokSecret = null/);
 assert.match(RESTRICTED_GEMINI_SYSTEM,/No artist profile, roadmap, saved memory, previous chat, uploads/);
 const api = readFileSync('app/api/byok/route.ts','utf8');
 assert.match(api,/body.consent !== true/); assert.match(api,/body.googleEligible !== true/);
 assert.match(api,/body.paidPrivate === true \? "paid-private" : "restricted"/);
});

test('free-provider privacy defaults remain restricted even with generic paid consent', () => {
 for (const provider of ['groq','openrouter','mistral','together']) {
  assert.equal(restrictedGemini({ provider }),true);
  assert.equal(restrictedGemini({ provider, contextMode:'paid-private' }),true);
 }
 const page=readFileSync('lib/ai/free-provider-guides.ts','utf8');
 assert.match(page,/Organization-level/); assert.match(page,/50\/day/); assert.match(page,/downstream providers/);
});
