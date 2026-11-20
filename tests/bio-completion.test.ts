import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildSourceBoundBio,isBioCompletionRequest} from '../lib/agent/bio-completion';
import {auditBioLengths} from '../lib/agent/bio-lengths';
import {readFileSync} from 'node:fs';
const source='Vale Circuit is a songwriter and producer in Chicago making instrumental electronic music; started in2021. First independent EP Night Signals in2025. Quiet city nights.';
test('sparse biography completes all four drafts without long model-generated content',()=>{
 const b=buildSourceBoundBio({artistName:'Vale Circuit',roles:'songwriter and producer',city:'Chicago',genre:'instrumental electronic music',startedYear:'2021',releaseTitle:'Night Signals',releaseYear:'2025',releaseDescription:'First independent EP',story:'Quiet city nights'},source);
 assert.ok(b.content);assert.match(b.content,/## Tagline/);assert.match(b.content,/## Short bio/);assert.match(b.content,/## Spotify bio/);assert.match(b.content,/## Press bio/);
 assert.match(b.content,/shorter factual draft/);assert.deepEqual(auditBioLengths(b.content),[]);
 assert.doesNotMatch(b.content,/Prophet|Ableton|Logan|mastering|second EP|She |He /);
});
test('copy-source boundary rejects invented values, accepts sparse input',()=>{
 assert.equal(buildSourceBoundBio({artistName:'Vale Circuit',city:'Paris'},source).content,null);
 assert.equal(buildSourceBoundBio({artistName:'Vale Circuit',releaseYear:'2026'},source).content,null);
 assert.ok(buildSourceBoundBio({artistName:'Vale Circuit'},source).content);
});
test('bio route uses compact tool and forces a visible conclusion',()=>{
 assert.equal(isBioCompletionRequest('Write my artist bio'),true);
 assert.equal(isBioCompletionRequest('Write my bio'),true);
 assert.equal(isBioCompletionRequest('Create my EPK and artist bio'),false);
 const route=readFileSync('app/api/chat/route.ts','utf8');
 assert.match(route,/tools: bioCompletion \? bioTools/);
 assert.match(route,/stepNumber === 0/);
 assert.match(route,/actual save result/);
});

import {qaSessionMessageLimit} from '../lib/agent/qa-allowance';
test('QA allowance affects one exact identity only until fixed expiry, never paid routing',()=>{
 const during=new Date('2026-11-20T02:00:00Z');
 assert.equal(qaSessionMessageLimit('ebe93d9c-1215-4cfb-b094-72c54cefc57c',20,during),200);
 assert.equal(qaSessionMessageLimit('other-user',20,during),20);
 assert.equal(qaSessionMessageLimit('ebe93d9c-1215-4cfb-b094-72c54cefc57c',null,during),null);
 assert.equal(qaSessionMessageLimit('ebe93d9c-1215-4cfb-b094-72c54cefc57c',20,new Date('2026-11-20T12:00:00Z')),20);
});

import {completedSingleDocumentSkill} from '../lib/agent/final-step';
test('single-document free skills conclude only after an actual persisted receipt',()=>{
 const skill={toolName:'use_skill',output:{skill:'create-content-calendar'}};
 assert.equal(completedSingleDocumentSkill([{toolResults:[skill,{toolName:'create_document',output:{item_id:'saved-item'}}]}]),true);
 assert.equal(completedSingleDocumentSkill([{toolResults:[skill,{toolName:'create_document',output:{document_id:'generated-only'}}]}]),false);
 assert.equal(completedSingleDocumentSkill([{toolResults:[skill,{toolName:'create_document',output:{item_id:'x',saved:false,error:'failed'}}]}]),false);
 assert.equal(completedSingleDocumentSkill([{toolResults:[{toolName:'use_skill',output:{skill:'create-an-epk'}},{toolName:'create_document',output:{item_id:'x'}}]}]),false);
 assert.equal(completedSingleDocumentSkill([{toolResults:[{...skill,output:{skill:'create-content-calendar',locked:true}},{toolName:'create_document',output:{item_id:'x'}}]}]),false);
 const route=readFileSync('app/api/chat/route.ts','utf8');
 assert.match(route,/totalMs:120_000,stepMs:60_000,chunkMs:20_000/);
 assert.match(route,/isFreeTier && completedSingleDocumentSkill\(steps\)/);
});
