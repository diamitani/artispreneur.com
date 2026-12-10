import assert from "node:assert/strict";
import { test } from "node:test";
import { runPremiumEpk } from "../../lib/epk/premium-epk";
const source="https://example.org/fixture";
const words="The artist wrote and recorded a set of songs at home, then worked with a trio to develop an arrangement for strings and piano. The next recording keeps these arrangements spare and focuses on the music developed with that trio.";
const brief={asOf:"2026-11-03",artist:{name:"Harbor Thread",identity:"Piano-led music for small rooms",location:"Portland",genre:"Chamber pop",booking:"book@example.org",bio:[words,words],bioSource:source},photos:["AQ==","Ag==","Aw==","BA=="].map((data,i)=>({data:`data:image/jpeg;base64,${data}`,alt:`Fixture ${i}`,credit:"QA fixture",source,kind:"press-photo",approvedForKit:true})),releases:[{title:"Harbor",date:"2026-10-02",type:"Single",source},{title:"Glass",date:"2026-12-02",type:"Single",source}],links:[{label:"Music",url:source,kind:"music"}],proof:[{label:"Venue newsletter subscribers",value:"131",date:"2026-10-02",source}]};
const fake=Buffer.concat([Buffer.from("%PDF-"),Buffer.alloc(1500)]);
test("premium skill shares editorial HTML with print, retains sourced facts and keeps output private",async()=>{
 const result=await runPremiumEpk(brief,async html=>{assert.match(html,/Featured release · Harbor/);assert.match(html,/Scheduled/);assert.match(html,/131/);assert.match(html,/As of Oct 2, 2026/);assert.equal((html.match(/<section class="sheet/g)||[]).length,4);return fake;});
 assert.equal(result.status,"review_required");assert.equal(result.published,false);
});
test("blocks thin briefs or duplicate photos without even calling Chromium",async()=>{
 const noRender=async()=>{throw new Error("should not render");};
 const result=await runPremiumEpk({...brief,photos:Array(4).fill(brief.photos[0]),proof:[]},noRender);
 assert.equal(result.status,"needs_input");assert.equal(result.pending.length,2);assert.equal("pdf" in result,false);
});
test("rejects unsafe sources and unapproved images",async()=>{
 await assert.rejects(runPremiumEpk({...brief,photos:[{...brief.photos[0],approvedForKit:false}]},async()=>fake));
 await assert.rejects(runPremiumEpk({...brief,links:[{label:"Bad",url:"javascript:alert(1)",kind:"music"}]},async()=>fake));
});
