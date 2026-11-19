import {test} from 'node:test';
import assert from 'node:assert/strict';
import {estimateTrackValuation,generateCatalogueCsv} from '../lib/catana/export-spreadsheet';
import {buildMasterCatalogueWorkbook} from '../lib/catana/master-catalogue-exporter';
import {validateSplits,generateSplitSheetHtml} from '../lib/catana/split-sheets';
import type {CatalogTrack} from '../components/catalog/types';
const track={id:'qa-tone',user_id:'qa',title:'Synthetic tone',isrc:null,status:'draft',duration_seconds:2,bpm:null,musical_key:null,primary_genre:null,audio_file_url:'private://qa',audio_file_size:64,audio_format:'wav',completeness_score:0,sync_ready:null,copyright_alert:null,created_at:'2026-10-07T00:00:00Z',metadata:{}} as CatalogTrack;
test('missing financial inputs are unknown, explicit zero remains zero',()=>{
 assert.equal(estimateTrackValuation({...track,metadata:{annual_royalties_usd:false}}).estimatedAnnualRoyaltiesUsd,null);
 assert.deepEqual(estimateTrackValuation(track),{estimatedAnnualRoyaltiesUsd:null,catalogueValuationUsd:null,valuationMultiple:null});
 assert.deepEqual(estimateTrackValuation({...track,metadata:{annual_royalties_usd:0,valuation_multiple:9}}),{estimatedAnnualRoyaltiesUsd:0,catalogueValuationUsd:0,valuationMultiple:9});
});
test('CSV never invents streams, ownership, technical metadata or valuation',()=>{
 const csv=generateCatalogueCsv([track]);assert.doesNotMatch(csv,/15000|Independent Artist|44100|16-bit|Hip-Hop|100%|\$57|\$513/);
 assert.match(csv,/UNKNOWN/);
});
test('workbook has no invented split/signature/provider/verification receipts',()=>{
 const w=buildMasterCatalogueWorkbook([track]);const s=JSON.stringify(w);
 assert.doesNotMatch(s,/44100|Hip-Hop \/ Rap|DistroKid|ASCAP|sha256-verified|sha256-agreement|env_0001|Artist Confirmed|Verified dual|100.00% Verified/);
 assert.match(s,/MISSING_PUB_SPLIT/);assert.match(s,/MISSING_MASTER_SPLIT/);assert.match(s,/Unknown \/ incomplete data/);
});
test('empty split pools are not complete and HTML identifies the unsigned draft',()=>{
 const v=validateSplits([],[]);assert.equal(v.is_complete,false);assert.equal(v.errors.length,2);
 const html=generateSplitSheetHtml({id:'qa',track_id:track.id,composition_title:track.title,recording_title:track.title,artist_name:'Unknown',created_at:track.created_at,governing_jurisdiction:'Not supplied',publishing_splits:[],master_splits:[],agreements:[],validation:v});
 assert.match(html,/unsigned review draft/);assert.doesNotMatch(html,/serves as an evidence package/);
});

test("export does not invent matched royalty imports or signed agreements",()=>{
 const w=buildMasterCatalogueWorkbook([track]);assert.equal(w.tabs.royaltyImports.rows.length,0);assert.equal(w.tabs.royaltyReconciliation.rows.length,0);assert.equal(w.tabs.agreements.rows.length,0);
});


// ART-23: empty desks fit the visible viewport without moving saved cards.
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import DeskCanvas from '../components/desks/DeskCanvas';
import {readFileSync} from 'node:fs';
// tsx honors the repository's jsx:preserve setting (classic JSX at test time).
(globalThis as any).React = React;
const noop=()=>{};
const canvasProps={accent:'#FFC61A',starters:[{title:'A complete starter title',prompt:'Draft only'}],highlightId:null,onOpen:noop,onMove:noop,onArrange:noop,onCreate:noop,onStarter:noop};
test('empty canvas uses available width and normal-flow starters',()=>{
 const html=renderToStaticMarkup(React.createElement(DeskCanvas,{...canvasProps,items:[]}));
 assert.match(html,/width:100%;height:auto;min-height:100%/);
 assert.match(html,/data-testid="desk-empty-state"/);
 assert.match(html,/A complete starter title/);
 assert.doesNotMatch(html,/left-1\/2|top-\[38%\]|-translate-x-1\/2/);
});
test('populated canvas keeps stored coordinates and the scrollable board',()=>{
 const item={id:'canvas-fixture',title:'Saved note',type:'note',body:'Unchanged',status:'draft',source:'user',canvas_x:900,canvas_y:700,updated_at:'2026-10-10T00:00:00Z'};
 const html=renderToStaticMarkup(React.createElement(DeskCanvas,{...canvasProps,items:[item as any]}));
 assert.match(html,/left:900px;top:700px/);
 assert.doesNotMatch(html,/data-testid="desk-empty-state"/);
 assert.match(html,/width:1484px/);
});
test('EPK descriptor uses registered builder and disclaims unavailable execution',()=>{
 const descriptor=readFileSync('agents/skills/create-an-epk/SKILL.md','utf8');
 assert.match(descriptor,/build_complete_epk/);
 assert.match(descriptor,/BYOK chat is review-only/);
 assert.match(descriptor,/No dedicated Canva/);
 assert.doesNotMatch(descriptor,/deploy_to_vercel|extract_metadata|generate_engagement_score|degrades gracefully to deterministic/);
});

import {generatePrintableHtml} from '../lib/agent/sandbox';
test('printable documents escape every untrusted field and never claim verification',()=>{
 const html=generatePrintableHtml('<img src=x onerror=alert(1)>','<script>bad()</script>','</title><script>bad()</script>','<svg onload=bad()>');
 assert.doesNotMatch(html,/<script>|<img|<svg|Verified by/);
 assert.match(html,/&lt;script&gt;bad\(\)&lt;\/script&gt;/);
 assert.match(html,/Draft prepared with Artispreneur/);
});
test('HTML is never represented as a Word archive',()=>{
 const sandbox=readFileSync('lib/agent/sandbox.ts','utf8');
 const tools=readFileSync('app/api/chat/tools.ts','utf8');
 assert.doesNotMatch(sandbox,/docxBase64/);
 assert.doesNotMatch(tools,/outputFormat = "word"|docxBase64/);
 assert.match(tools,/Word export is unavailable/);
});

test('generic styled HTML escapes content and rejects active link schemes',()=>{
 const tools=readFileSync('app/api/chat/tools.ts','utf8');
 assert.match(tools,/title = escapeDocumentText\(title\)/);
 assert.match(tools,/let html = escapeDocumentText\(markdown\)/);
 assert.match(tools,/https\?:/);
});


// ART-16: aggregate sources must not invent totals from errors or capped reads.
import {countOrUnknown,completeRows,tokenTotal} from '../lib/admin-metrics';
test('admin counts preserve exact zero and unknown failures',()=>{
 assert.equal(countOrUnknown({count:0,error:null}),0);
 assert.equal(countOrUnknown({count:0,error:{message:'source failed'}}),null);
 assert.equal(countOrUnknown({count:null,error:null}),null);
 assert.equal(countOrUnknown({count:-1,error:null}),null);
 assert.equal(completeRows({count:2,error:null,data:[1]}),false);
 assert.equal(tokenTotal({count:0,error:null,data:[]}),0);
 assert.equal(tokenTotal({count:2,error:null,data:[{tokens_used:3}]}),null);
 assert.equal(tokenTotal({count:1,error:null,data:[{tokens_used:null}]}),null);
 assert.equal(tokenTotal({count:2,error:null,data:[{tokens_used:3},{tokens_used:0}]}),3);
});
test('admin metrics do not fabricate revenue, mock receipts or nonexistent budget fields',()=>{
 const route=readFileSync('app/api/admin/metrics/route.ts','utf8');
 assert.doesNotMatch(route,/getMockMetrics|mock: true|period_start|select\("tokens_used,tokens_reserved"/);
 assert.match(route,/mrr: null, paidUsers: null, conversionRate: null/);
 assert.match(route,/gte\("budget_date"/);
 const source=readFileSync('components/console/AdminDashboard.tsx','utf8');
 assert.doesNotMatch(source,/revenue\.mrr.*toFixed|users\.total \?\? 0/);
 assert.match(source,/Requires reconciled payment records/);
});


test("split totals cannot hide negative, excessive or non-finite individual shares",()=>{
 const publishing=(shares:number[])=>shares.map((share,i)=>({contributor_name:`Writer ${i}`,role:"Writer",writer_share_percent:share,publisher_share_percent:0,total_composition_share_percent:share}));
 const masters=(shares:number[])=>shares.map((share,i)=>({contributor_name:`Owner ${i}`,role:"Artist",ownership_percent:share,revenue_share_percent:share}));
 for(const invalid of [[-10,110],[NaN,100],[Infinity,-Infinity],[101,-1]]){
  const p=validateSplits(publishing(invalid),masters([100]));assert.equal(p.is_publishing_valid,false);assert.equal(p.is_complete,false);
  const m=validateSplits(publishing([100]),masters(invalid));assert.equal(m.is_master_valid,false);assert.equal(m.is_complete,false);
 }
 assert.equal(validateSplits(publishing([33.33,33.33,33.34]),masters([50,50])).is_complete,true);
 assert.equal(validateSplits(publishing([99.99]),masters([100])).is_complete,false);
});

test("catalog split editor stacks its controls and scrolls readable tables on narrow screens",()=>{
 const source=readFileSync('components/catalog/TrackPageViewModal.tsx','utf8');
 assert.equal((source.match(/flex flex-col gap-3 border-b border-line pb-3 sm:flex-row/g)??[]).length,3);
 assert.equal((source.match(/w-full min-w-\[760px\] text-left text-xs/g)??[]).length,2);
});


test("adding an agreement creates an unsigned draft with no invented party or effective date",()=>{
 const source=readFileSync("components/catalog/TrackPageViewModal.tsx","utf8");
 const add=source.slice(source.indexOf("const addAgreement ="),source.indexOf("  return (",source.indexOf("const addAgreement =")));
 assert.match(add,/status: "draft"/);assert.match(add,/effective_date: ""/);
 assert.doesNotMatch(add,/Fully executed|status: "signed"|\[editArtist, "Producer"\]/);
 assert.match(source,/Your changes were not saved/);assert.match(source,/role="alert"/);
});
test("editing split totals does not certify sync clearance or fabricate a jurisdiction",()=>{
 const source=readFileSync("app/api/catalog/splits/route.ts","utf8");
 assert.doesNotMatch(source,/sync_ready: validation|copyright_alert: !validation|State of California/);
 assert.match(source,/governing_jurisdiction: z.string\(\).default\("Not supplied"\)/);
});


test("split HTML escapes the title and reference and never invents missing affiliations or terms",()=>{
 const html=generateSplitSheetHtml({id:'</div><script>bad()</script>',track_id:'qa',composition_title:'</title><script>bad()</script>',recording_title:'QA',artist_name:'QA',created_at:'2026-11-19T00:00:00Z',governing_jurisdiction:'Not supplied',publishing_splits:[{contributor_name:'QA',role:'Writer',writer_share_percent:100,publisher_share_percent:0,total_composition_share_percent:100}],master_splits:[{contributor_name:'QA',role:'Artist',ownership_percent:100,revenue_share_percent:100}],agreements:[],validation:validateSplits([],[])});
 assert.doesNotMatch(html,/<script>|On file|Self-Published|>Independent<|>Standard</);
 assert.match(html,/&lt;script&gt;bad/);assert.match(html,/Content-Security-Policy/);assert.match(html,/default-src 'none'/);
});

test("catalog CSV preserves zero shares and survives legacy object or malformed split data",()=>{
 const valid={...track,metadata:{publishing_splits:[{contributor_name:"Zero Writer",total_composition_share_percent:0}],master_splits:[{contributor_name:"Zero Owner",ownership_percent:0}]}};
 assert.match(generateCatalogueCsv([valid as CatalogTrack]),/Zero Writer \(0%\)/);assert.match(generateCatalogueCsv([valid as CatalogTrack]),/Zero Owner \(0%\)/);
 const legacy={...track,metadata:{splits:{artist:100},agreements:"invalid",publishing_splits:[null],master_splits:[]}};
 assert.doesNotThrow(()=>generateCatalogueCsv([legacy as any]));
});
test("catalog CSV prevents user text from executing as spreadsheet formulas",()=>{
 const csv=generateCatalogueCsv([{...track,title:"=1+1",metadata:{artist:" @SUM(A1)",credits:"+123"}}]);
 assert.match(csv,/'=1\+1/);assert.match(csv,/' @SUM\(A1\)/);assert.match(csv,/'\+123/);
 assert.match(csv,/not verified clearance/);
});
