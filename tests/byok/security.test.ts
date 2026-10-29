import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { encryptKey, decryptKey } from "../../lib/ai/key-crypto";
import { AI_PLANS } from "../../lib/ai/plans";
process.env.BYOK_ENCRYPTION_KEY = "a".repeat(64);
test("encrypted keys round trip, are randomized and don't contain plaintext", () => {
 const plain="sk-test-not-a-real-secret-key";const a=encryptKey(plain,"user-a","openai");const b=encryptKey(plain,"user-a","openai");
 assert.notEqual(a,b);assert.equal(a.includes(plain),false);assert.equal(decryptKey(a,"user-a","openai"),plain);
});
test("wrong user/provider and tampering fail authentication", () => {
 const e=encryptKey("test-secret","user-a","google");
 assert.throws(()=>decryptKey(e,"user-b","google"));assert.throws(()=>decryptKey(e,"user-a","openai"));
 const v=e.split('.');v[3]=Buffer.from("tampered").toString('base64');assert.throws(()=>decryptKey(v.join('.'),"user-a","google"));
});
test("missing or malformed encryption key fails closed", () => {
 const previous=process.env.BYOK_ENCRYPTION_KEY;process.env.BYOK_ENCRYPTION_KEY="invalid";
 assert.throws(()=>encryptKey("test","user","google"));process.env.BYOK_ENCRYPTION_KEY=previous;
});
test("key endpoint cannot return plaintext, scopes metadata and disables caching", () => {
 const route=readFileSync("app/api/settings/ai-key/route.ts","utf8");
 assert.match(route,/select\("provider,updated_at"\)/);assert.match(route,/eq\("user_id", user.id\)/);assert.match(route,/no-store/);assert.match(route,/headers.get\("origin"\)/);
 assert.doesNotMatch(route,/console\.|return.*body\.key/);
});
test("ciphertext is service-role only and claims are owner/run bound", () => {
 const sql=readFileSync("supabase/migrations/025_user_ai_keys.sql","utf8");
 assert.match(sql,/revoke all on public.user_ai_keys from public, anon, authenticated/);
 assert.match(sql,/user_id=p_user_id and project_id=p_project_id/);assert.match(sql,/record->>'byok'='true'/);
});
test("BYOK cannot call paid helpers or silently fall back after a key failure", () => {
 const chat=readFileSync("app/api/chat/route.ts","utf8");
 assert.match(chat,/lastUser && !credential/);assert.match(chat,/credential \? retrieveKeyword : retrieve/);
 // BYOK and free-pool turns get only the cost-free tool set: no sandbox, computer use, video, AI ingest or metered app actions.
 assert.match(chat,/tools: credential \|\| usePool \? byokTools : tools/);
 assert.match(chat,/lastUser && !onOwnKey && !isFreeTier/);assert.match(chat,/credential \|\| byokSecret \|\| isFreeTier \? retrieveKeyword : retrieve/);
 // BYOK (and free-pool) turns get only the cost-free tool set: no sandbox, computer use, video, AI ingest or metered app actions.
 assert.match(chat,/tools: onOwnKey \|\| isFreeTier \? byokTools : tools/);
 const free=chat.slice(chat.indexOf("function costFreeTools("), chat.indexOf("interface IncomingMessage"));
 for (const paid of ["SANDBOX_COMPILER_TOOL_NAME","COMPUTER_USE_TOOL_NAME","VIDEO_TOOL_NAME","CATALOGUE_INGEST_TOOL_NAME","RUN_APP_ACTION_TOOL_NAME","FIND_APP_ACTIONS_TOOL_NAME"]) assert.ok(!free.includes(paid), paid);
 assert.match(free,/createDocumentTool\(desk, gate, \{ costFree: true \}\)/);
 assert.match(free,/createEpkBuildTool\(desk, gate, \{ costFree: true \}\)/);
 const tools=readFileSync("app/api/chat/tools.ts","utf8");
 assert.equal((tools.match(/if \(!opts\.costFree\) try \{\n\s+const \{ evaluateDeliverableQuality \}/g) ?? []).length, 2, "paid quality checks are skipped in cost-free mode");
 const store=readFileSync("lib/ai/user-key.ts","utf8");assert.match(store,/if \(error\) throw/);
 // BYOK and free-pool turns never reserve or settle Artispreneur budget or credits.
 assert.match(chat,/if \(credential \|\| usePool \|\| settled\) return;/);
 // BYOK turns never reserve or settle Artispreneur budget or credits.
 assert.match(chat,/if \(credential \|\| byokSecret \|\| isFreeTier \|\| settled\) return;/);
});
test("AI plans preserve approved amounts and disclose bounded fair use",()=>{
 assert.equal(AI_PLANS['ai-regular'].amountCents,1999);assert.equal(AI_PLANS['ai-unlimited'].amountCents,19900);
 assert.equal(AI_PLANS['ai-unlimited'].dailyTokens,5000000);
});

test("migration preserves disabled rollout and legacy budget function", () => {
 const sql=readFileSync("supabase/migrations/025_user_ai_keys.sql","utf8");
 assert.doesNotMatch(sql,/function public\.rostr_claim_run\(/);
 assert.match(sql,/function public\.rostr_claim_run_paid_ai\(/);
 const hub=readFileSync("lib/rostr/hub.ts","utf8");
 assert.match(hub,/ARTISPRENEUR_BYOK_ENABLED === "true" \? "rpc\/rostr_claim_run_paid_ai" : "rpc\/rostr_claim_run"/);
});
test("subscription sync rejects older replacement ownership", () => {
 const sql=readFileSync("supabase/migrations/025_user_ai_keys.sql","utf8");
 assert.match(sql,/user_ai_subscriptions.stripe_created<excluded.stripe_created/);
 assert.match(sql,/user_ai_subscriptions.stripe_subscription_id=excluded.stripe_subscription_id/);
});

test("xAI keys are user/provider bound",()=>{
 const c=encryptKey("test-xai-not-a-secret","u","xai");
 assert.equal(decryptKey(c,"u","xai"),"test-xai-not-a-secret");
 assert.throws(()=>decryptKey(c,"other","xai"));
 assert.throws(()=>decryptKey(c,"u","openai"));
});
test("pilot is bounded and cannot call paid or external helpers",()=>{
 const s=readFileSync("app/api/agent-grok/route.ts","utf8");
 assert.match(s,/starterConsent !== true/);assert.match(s,/agent_claim_starter/);
 assert.match(s,/sourceKind === "academy"/);assert.match(s,/maxRetries:0/);
 assert.match(s,/abortSignal:req.signal/);
 assert.doesNotMatch(s,/paidModel|createGateway|retrieveHybrid|evaluateArtistIntent/);
 const chat=readFileSync("app/api/chat/route.ts","utf8");assert.doesNotMatch(chat,/MOCK_TEXT|mockStream/);
});
test("starter claims serialize and stay service-only",()=>{
 const s=readFileSync("supabase/migrations/027_xai_starter.sql","utf8");
 assert.match(s,/pg_advisory_xact_lock/);assert.match(s,/coalesce\(n,0\)>=5/);
 assert.match(s,/coalesce\(n,0\)>=50/);assert.match(s,/coalesce\(n,0\)>=2/);
 assert.match(s,/revoke all on function public.agent_claim_starter\(uuid\) from public,anon,authenticated/);
});
