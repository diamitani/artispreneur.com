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
test('sentence-initial capitals from the source are lowercased mid-sentence',()=>{
 const src='I am Cedar Vale. Debut single Lantern Room came out in 2024, and my debut show followed.';
 const b=buildSourceBoundBio({artistName:'Cedar Vale',releaseTitle:'Lantern Room',releaseYear:'2024',releaseDescription:'Debut single'},src);
 assert.ok(b.content);
 assert.match(b.content,/Cedar Vale's debut single is "Lantern Room"/);
 const proper=buildSourceBoundBio({artistName:'Cedar Vale',releaseTitle:'Lantern Room',releaseDescription:'Blue Hour session'},'Cedar Vale: Blue Hour session "Lantern Room" recorded live.');
 assert.match(proper.content!,/Cedar Vale's Blue Hour session is "Lantern Room"/);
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


import {completedSingleDocumentSkill, pendingSingleDocumentSkill} from '../lib/agent/final-step';
test('single-document free skills conclude only after an actual persisted receipt',()=>{
 const skill={toolName:'use_skill',output:{skill:'create-content-calendar'}};
 assert.equal(completedSingleDocumentSkill([{toolResults:[skill,{toolName:'create_document',output:{item_id:'saved-item'}}]}]),true);
 assert.equal(completedSingleDocumentSkill([{toolResults:[skill,{toolName:'create_document',output:{document_id:'generated-only'}}]}]),false);
 assert.equal(completedSingleDocumentSkill([{toolResults:[skill,{toolName:'create_document',output:{item_id:'x',saved:false,error:'failed'}}]}]),false);
 assert.equal(completedSingleDocumentSkill([{toolResults:[{toolName:'use_skill',output:{skill:'create-an-epk'}},{toolName:'create_document',output:{item_id:'x'}}]}]),false);
 assert.equal(completedSingleDocumentSkill([{toolResults:[{...skill,output:{skill:'create-content-calendar',locked:true}},{toolName:'create_document',output:{item_id:'x'}}]}]),false);
 const route=readFileSync('app/api/chat/route.ts','utf8');
 assert.match(route,/timeout: FREE_CHAT_TIMEOUT, maxRetries: FREE_CHAT_MAX_RETRIES/);
 assert.match(route,/isFreeTier && completedSingleDocumentSkill\(steps\)/);
});

test('pending single-document skill forces the document call only after the artist answered',()=>{
 const useSkill={toolName:'use_skill',output:{skill:'write-brand-guidelines'}};
 // Selected, artist already answered (prior assistant text), no document attempt: force create_document.
 assert.equal(pendingSingleDocumentSkill([{toolResults:[useSkill]}],true),true);
 // First contact with no assistant exchange yet: the model must be free to ask questions first.
 assert.equal(pendingSingleDocumentSkill([{toolResults:[useSkill]}],false),false);
 // A saved receipt already exists: nothing to force.
 assert.equal(pendingSingleDocumentSkill([{toolResults:[useSkill,{toolName:'create_document',output:{item_id:'x'}}]}],true),false);
 // A failed attempt already ran: let the model react to the error, no forced loop.
 assert.equal(pendingSingleDocumentSkill([{toolResults:[useSkill,{toolName:'create_document',output:{saved:false,error:'failed'}}]}],true),false);
 // Locked or errored skill selection never forces.
 assert.equal(pendingSingleDocumentSkill([{toolResults:[{toolName:'use_skill',output:{skill:'write-brand-guidelines',locked:true}}]}],true),false);
 // Skills outside the single-document set never force.
 assert.equal(pendingSingleDocumentSkill([{toolResults:[{toolName:'use_skill',output:{skill:'create-an-epk'}}]}],true),false);
 const route=readFileSync('app/api/chat/route.ts','utf8');
 assert.match(route,/isFreeTier && pendingSingleDocumentSkill\(steps/);
 assert.match(route,/toolName: DOCUMENT_TOOL_NAME/);
});


test('temporary QA identity override is removed from chat and usage',()=>{
 const route=readFileSync('app/api/chat/route.ts','utf8');
 const usage=readFileSync('lib/agent/usage-server.ts','utf8');
 for(const source of [route,usage]){
  assert.doesNotMatch(source,/qaSessionMessageLimit|qa-allowance|ebe93d9c-1215-4cfb-b094-72c54cefc57c/);
  assert.match(source,/messageLimitFor\(await getTier/);
 }
});

test('bio shortcut requires a bio-writing request and respects explicit other skills',()=>{
 for(const request of [
  'Run set-up-dsp for separate fictional artist Cedar Echo. No artist bio or image assets confirmed. Save a draft readiness checklist.',
  'Help me claim artist profiles. My artist bio is unknown.',
  'Run artist-profile and draft an artist bio field checklist',
  'Run create-an-epk and write my bio',
  'Artist bio assets are missing, create a checklist',
 ]) assert.equal(isBioCompletionRequest(request),false,request);
 for(const request of ['Run create-an-artist-bio for Vale Circuit','Write my artist bio','Draft four short bios','Rewrite my Spotify bio','Use your artist bio skill and save all four bio drafts','Save all four bio drafts for Cedar Vale']) assert.equal(isBioCompletionRequest(request),true,request);
 const route=readFileSync('app/api/chat/route.ts','utf8');
 assert.match(route,/!skillSlug \|\| skillSlug === "create-an-artist-bio"/);
});

test("sparse bio prose uses a complete release sentence and avoids repeated genre",()=>{
 const b=buildSourceBoundBio({artistName:"Cedar Vale",roles:"indie-soul singer-songwriter",city:"Madison, Wisconsin",genre:"indie-soul",releaseTitle:"Lantern Room",releaseDescription:"debut single"},"Cedar Vale, indie-soul singer-songwriter, Madison, Wisconsin, debut single Lantern Room");
 assert.match(b.content!,/is an indie-soul singer-songwriter/);
 assert.doesNotMatch(b.content!,/making indie-soul/);
 assert.match(b.content!,/Cedar Vale\'s debut single is/);
 assert.deepEqual(auditBioLengths(b.content!),[]);
});
