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
