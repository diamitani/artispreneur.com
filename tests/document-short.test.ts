import {test} from 'node:test';import assert from 'node:assert/strict';import {documentContentSchema} from '../lib/agent/document-content';import {readFileSync} from 'node:fs';
test('document tool accepts exact nonempty short bodies, no padding required',()=>{assert.equal(documentContentSchema.parse('Fresh account tools passed.'),'Fresh account tools passed.');assert.equal(documentContentSchema.safeParse('').success,false);assert.match(readFileSync('app/api/chat/tools.ts','utf8'),/content: documentContentSchema/);});

import {auditLogoBrief} from '../lib/agent/logo-claims';
test('known unsupported brand workflow claims cannot pass the logo audit',()=>{
 assert.equal(auditLogoBrief('Search USPTO TESS for the mark.\nCanva instructions: Convert to outlines (if Canva Pro).').length,2);
 assert.deepEqual(auditLogoBrief('TESS is retired; do not use it.\nCanva outline support is unknown and unverified.\nProposed monochrome wordmark.'),[]);
 const source=readFileSync('app/api/chat/tools.ts','utf8');assert.ok(source.indexOf('auditLogoBrief(content)')<source.indexOf('const cleanTitle = title.trim()'));
});
test('missing final replies are refunded even when a skill-selection tool ran',()=>{
 const source=readFileSync('app/api/chat/route.ts','utf8');assert.match(source,/if \(streamFailed \|\| !hasReplyText\) await refundMessage\(\);/);
});
