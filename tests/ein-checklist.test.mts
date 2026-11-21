import test,{mock} from "node:test";
import assert from "node:assert/strict";
let fail=false;
mock.module("server-only",{namedExports:{}});
mock.module("../lib/catana/safe-remote-fetch.ts",{namedExports:{safeRemoteFetch:async()=>{if(fail)throw Error("offline");return {status:200,body:Buffer.from("<p>Get an EIN now, free. Register it with your state before you apply. Behavioral Financial Type of relationship. "+"source ".repeat(100)+"</p>")}}}});
const {isEinChecklistRequest,buildEinChecklist}=await import("../lib/agent/ein-checklist");
test("EIN deterministic checklist routing does not hijack a different selected skill",()=>{
 assert.equal(isEinChecklistRequest("Prepare an EIN readiness checklist","get-ein"),true);
 assert.equal(isEinChecklistRequest("Prepare an EIN readiness checklist","artist-bio"),false);
 assert.equal(isEinChecklistRequest("Submit an EIN application"),false);
});

test("EIN draft reports read receipts and does not invent successful verification when sources fail",async()=>{
 const draft=await buildEinChecklist();assert.equal(draft.sourceChecks.every(s=>s.read),true);assert.match(draft.content,/free directly from the IRS/);assert.match(draft.content,/No application was prepared or submitted/);
 fail=true;const unavailable=await buildEinChecklist();assert.equal(unavailable.sourceChecks.some(s=>s.read),false);assert.match(unavailable.content,/Not verified in this check/);assert.doesNotMatch(unavailable.content,/The IRS says an EIN can be obtained free/);
});
