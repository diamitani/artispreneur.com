import {test} from 'node:test';import assert from 'node:assert/strict';import {documentContentSchema} from '../lib/agent/document-content';import {readFileSync} from 'node:fs';
test('document tool accepts exact nonempty short bodies, no padding required',()=>{assert.equal(documentContentSchema.parse('Fresh account tools passed.'),'Fresh account tools passed.');assert.equal(documentContentSchema.safeParse('').success,false);assert.match(readFileSync('app/api/chat/tools.ts','utf8'),/content: documentContentSchema/);});

import {auditLogoBrief} from '../lib/agent/logo-claims';
test('known unsupported brand workflow claims cannot pass the logo audit',()=>{
 assert.equal(auditLogoBrief('Search USPTO TESS for the mark.\nCanva instructions: Convert to outlines (if Canva Pro).').length,2);
 assert.deepEqual(auditLogoBrief('TESS is retired; do not use it.\nCanva outline support is unknown and unverified.\nProposed monochrome wordmark.'),[]);
assert.equal(auditLogoBrief('Freelance rates are $150-$500.\nAll assets are royalty-free.').length,2);
assert.deepEqual(auditLogoBrief('Do not assume any font is royalty-free; confirm the license.'),[]);
 const source=readFileSync('app/api/chat/tools.ts','utf8');assert.ok(source.indexOf('auditLogoBrief(content)')<source.indexOf('const cleanTitle = title.trim()'));
});
test('missing final replies are refunded even when a skill-selection tool ran',()=>{
 const source=readFileSync('app/api/chat/route.ts','utf8');assert.match(source,/if \(streamFailed \|\| !hasReplyText\) await refundMessage\(\);/);
});

import {boundedDraftKind,buildBoundedDraft} from '../lib/agent/bounded-drafts';
test('bounded draft routing preserves explicit selected skill and full-design discovery',()=>{
 assert.equal(boundedDraftKind('Save compact Brand Guidelines for fictional North Window'),'write-brand-guidelines');
 assert.equal(boundedDraftKind('Save compact Music Licensing Brief checklist'),'license-music');
 assert.equal(boundedDraftKind('Save text-only Brand Logo brief'),'create-brand-logo');
 assert.equal(boundedDraftKind('Save compact Brand Logo brief','license-music'),null);
 assert.equal(boundedDraftKind('Help me create my brand logo; ask me about my sound'),null);
 assert.equal(boundedDraftKind('Do not save a compact Brand Logo brief'),null);
 assert.equal(boundedDraftKind('Save a compact Brand Logo brief containing only this exact text'),null);
 assert.equal(boundedDraftKind('Save compact Brand Logo brief '+ 'x'.repeat(12000)),null);
});
test('bounded source receipts do not infer biography, rights, prices, rendered readability or software steps',()=>{
 for(const kind of ['write-brand-guidelines','create-brand-logo','license-music'] as const){
  const p=buildBoundedDraft(kind,'Known facts: fictional North Window, folk, black and white.');
  assert.match(p.content,/Supplied source note/);assert.match(p.content,/not independently verified/);assert.doesNotMatch(p.content,/fingerpicked|#00FF00|TESS|Convert to outlines|\$[0-9]/);
 }
 const p=buildBoundedDraft('write-brand-guidelines','<script>x</script> [link](https://example.com)');assert.doesNotMatch(p.content,/<script>/);assert.match(p.content,/&lt;script/);
 assert.throws(()=>buildBoundedDraft('license-music','x'.repeat(12001)));
});

test('catalog receipt describes a reused row without registration or enrichment claims',()=>{const s=readFileSync('components/catalog/TrackUploadModal.tsx','utf8');assert.doesNotMatch(s,/Track Successfully Registered|is now live/);assert.match(s,/matching upload reuses the existing record/);});

test('trademark lesson and exported corpus name the current USPTO search and no stale fees',()=>{
 const lesson=readFileSync('data/lessons/how-to-trademark-your-music.md','utf8');
 assert.match(lesson,/tmsearch\.uspto\.gov/);
 assert.doesNotMatch(lesson,/TESS \(Trademark Electronic Search System\) tool/);
 assert.doesNotMatch(lesson,/\$\d+ to \$\d+ per class/);
 const corpus=readFileSync('content/rag/corpus.json','utf8');
 assert.match(corpus,/tmsearch\.uspto\.gov/);
 assert.doesNotMatch(corpus,/TESS \(Trademark Electronic Search System\) tool/);
 assert.doesNotMatch(corpus,/\$225 to \$400/);
});
