import assert from "node:assert/strict";
import { test } from "node:test";
import { executePremiumEpkTeam, premiumBrief, runPremiumEpk } from "../../lib/epk/premium-epk";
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

test("Artie hands off the sourced plan to independent evidence review and then private delivery", async () => {
  const calls: string[] = [];
  const tools = {
    async render(html: string) {
      calls.push("render");
      assert.match(html, /Featured release · Harbor/);
      assert.match(html, /book@example.org/);
      return fake;
    },
    async savePrivate(kit: { html: string; pdf: Buffer }) {
      calls.push("save");
      assert.match(kit.html, /Harbor Thread/);
      assert.equal(kit.pdf, fake);
      return { htmlUrl: "/private/html", pdfUrl: "/private/pdf" };
    },
  };
  const thin = await executePremiumEpkTeam(premiumBrief.parse({ ...brief, proof: [] }), tools);
  assert.equal(thin.status, "needs_input");
  assert.deepEqual(thin.handoffs.map(h => h.outcome), ["completed", "needs_input"]);
  assert.deepEqual(calls, []);
  const kit = await executePremiumEpkTeam(premiumBrief.parse(brief), tools);
  assert.deepEqual(calls, ["render", "save"]);
  assert.equal(kit.published, false);
  assert.deepEqual(kit.handoffs.map(h => h.specialistId), ["epk-builder-agent", "outreach-agent", "day-to-day-manager"]);
  assert.equal(kit.status === "review_required" && kit.pdfUrl, "/private/pdf");
});

test("a render or storage failure never issues a private kit receipt", async () => {
  const parsed = premiumBrief.parse(brief);
  await assert.rejects(executePremiumEpkTeam(parsed, {
    async render() { throw Error("render failed"); },
    async savePrivate() { assert.fail("must not save after a render failure"); },
  }), /render failed/);
  await assert.rejects(executePremiumEpkTeam(parsed, {
    async render() { return fake; },
    async savePrivate() { throw Error("storage failed"); },
  }), /storage failed/);
});
