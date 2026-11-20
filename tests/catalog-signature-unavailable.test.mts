import test, {mock} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
let signedIn=true;
mock.module("../lib/supabase/server.ts",{namedExports:{getRequestUser:async()=>signedIn?{id:"qa"}:null}});
const {POST}=await import("../app/api/catalog/splits/send/route");
test("legacy catalog signature endpoint cannot report a send without a delivery provider",async()=>{
 const response=await POST();assert.equal(response.status,503);
 const data=await response.json();assert.equal(data.sent,false);assert.equal(data.success,false);assert.match(data.error,/Nothing was sent/);
 const source=readFileSync('app/api/catalog/splits/send/route.ts','utf8');assert.doesNotMatch(source,/dispatchCatalogueWebhook|createServiceClient|pending_signature|split_sheet_sent_at/);
});
test("legacy catalog signature endpoint still requires sign-in",async()=>{
 signedIn=false;assert.equal((await POST()).status,401);
});
test("catalog review UI does not offer a fake sending confirmation",()=>{
 const source=readFileSync('components/catalog/TrackPageViewModal.tsx','utf8');
 assert.doesNotMatch(source,/Approve & Send|Split sheet sent to|api\/catalog\/splits\/send/);
 assert.match(source,/Signature sending is not available here/);
});
