import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { allowedBuiltinModel, assertBuiltinModel } from '../lib/ai/gemini-policy';
import { GEMINI_FREE_MODELS } from '../lib/model-router';
import { CHAT_MODELS } from '../lib/agent/model-selection';
test('built-in Gemini4 floor fails closed, without silently substituting a paid model', () => {
 for(const id of ['google/gemini-2.5-flash','google/gemini-3.7-flash','gemini-pro','gemini-omni-flash-preview']) { assert.equal(allowedBuiltinModel(id),false);assert.throws(()=>assertBuiltinModel(id)); }
 for(const id of ['google/gemini-3.8-flash','google/gemini-4-hydrogen','google/gemini-4-argon','google/gemini-4-neon','google/gemini-8-flash','openai/gpt-4o-mini']) assert.equal(allowedBuiltinModel(id),true);
 assert.ok(CHAT_MODELS.filter(m=>m.id.includes('gemini')).every(m=>allowedBuiltinModel(m.id)));
 assert.deepEqual(GEMINI_FREE_MODELS,[]);
});
test('personal Google keys never enter the shared free pool', () => {
 const source=readFileSync('lib/ai/free-pool.ts','utf8');
 assert.match(source,/function geminiFreeKey\(\): null \{ return null;/);
 assert.doesNotMatch(source,/process\.env\.(GOOGLE_GENERATIVE_AI_API_KEY|GEMINI_API_KEY)/);
 assert.doesNotMatch(source,/createGoogleGenerativeAI/);
 assert.match(source,/if \(!isFreeModel\(modelId\)\)/);
 assert.match(readFileSync('lib/ai/provider.ts','utf8'),/\(assertBuiltinModel\(model\)\)/);
});

test('cost-saving3.8 Flash is exact exception and gateway default, never a free-pool model', () => {
 assert.equal(allowedBuiltinModel('google/gemini-3.8-flash-lite'),false);
 assert.equal(allowedBuiltinModel('google/gemini-3.8-live'),false);
 assert.match(readFileSync('lib/agent/model.ts','utf8'),/DEFAULT_AGENT_MODEL = "google\/gemini-3.8-flash"/);
});
