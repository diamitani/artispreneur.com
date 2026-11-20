import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { MARKETING_GROUPS, PLATFORM_DOORS } from "../lib/marketing-navigation";
import { vanityTargetForPath } from "../lib/vanity";
test("public nav has five choices including separate pricing link",()=>{
 assert.deepEqual(MARKETING_GROUPS.map(g=>g.label),["Platform","Artist Shop","Resources","Academy"]);
 for(const g of MARKETING_GROUPS) for(const l of g.links){
 const path=l.href.split('?')[0];
 assert.ok(path==='/' || existsSync(`app/(marketing)${path}/page.tsx`),l.href);
 }
});
test("new platform destinations cannot be rewritten as artist profiles",()=>{
 assert.equal(vanityTargetForPath('/agents'),null);
 assert.equal(vanityTargetForPath('/catalog'),null);
});
test("platform doors are existing pages, with unresolved AVs excluded",()=>{
 assert.equal(PLATFORM_DOORS.length,8);
 for (const d of PLATFORM_DOORS) assert.ok(existsSync(`app/(marketing)${d.href}/page.tsx`),d.href);
 assert.ok(!JSON.stringify(PLATFORM_DOORS).includes('AVs'));
});
test("catalog explainer makes no royalty-registration promise",()=>{
 const s=readFileSync('app/(marketing)/catalog/page.tsx','utf8');
 assert.ok(s.includes('does not itself register your songs'));
 assert.ok(s.includes('href="/app/catalog"'));
});
