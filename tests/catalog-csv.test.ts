import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseCsv,readTrackCsv,planCsvImport,csvCanonicalId} from '../lib/catana/csv-import';
test('CSV parser preserves quoted commas, double quotes, multiline cells and BOM',()=>{
 assert.deepEqual(parseCsv('title,artist\r\n"A, B","The ""Band"""\r\n'),[['title','artist'],['A, B','The "Band"']]);
 assert.equal(readTrackCsv('\uFEFFtrack_title,isrc\nReal,USAAA2600001').tracks[0].title,'Real');
 assert.equal(parseCsv('a,b\n"two\nlines",x')[1][0],'two\nlines');assert.throws(()=>parseCsv('a\n"open'),/Unclosed/);
});
test('rows require real identifiers/duration; no guessed metrics or genre',()=>{
 const p=readTrackCsv('title,isrc,duration\nNo evidence,,\nBad,not-isrc,3:00\nReal,,3:05\nSeconds,,185\nBadtime,,3:99');
 assert.equal(p.errors.length,3);assert.equal(p.tracks.length,2);assert.equal(p.tracks[0].duration_seconds,185);assert.equal(p.tracks[0].status,'draft');assert.equal(p.tracks[0].artist,null);
 assert.throws(()=>readTrackCsv('Title,title\nA,B'),/Duplicate/);
});
test('ISRC-first matching, title/duration fallback, conflict refusal, repeated statement dedupe',()=>{
 const existing=[{id:'master',title:'Different title',isrc:'US-AAA-26-00001',duration_seconds:190},{id:'other',title:' Night  Song ',isrc:null,duration_seconds:181}];
 const p=planCsvImport('title,isrc,duration\nNew title,USAAA2600001,200\nNight Song,,3:00\nNew song,USAAA2600002,\nNew song,USAAA2600002,',existing);
 assert.deepEqual(p.rows.map(r=>r.decision),['matched','matched','create','duplicate_in_csv']);assert.equal(p.rows[0].matchedId,'master');
 const conflict=planCsvImport('title,isrc,duration\nDifferent title,USAAA2600003,190',existing);assert.equal(conflict.rows[0].decision,'needs_review');
 const ambiguous=planCsvImport('title,duration\nNight Song,180',[...existing,{id:'second',title:'night song',isrc:null,duration_seconds:180}]);assert.equal(ambiguous.rows[0].decision,'needs_review');
});
test('canonical import ids are stable and owner/workspace isolated; stale catalog changes preview digest',()=>{
 assert.equal(csvCanonicalId('a','w','key'),csvCanonicalId('a','w','key'));assert.notEqual(csvCanonicalId('a','w','key'),csvCanonicalId('b','w','key'));assert.notEqual(csvCanonicalId('a','w','key'),csvCanonicalId('a','w2','key'));
 const text='title,isrc\nReal,USAAA2600001';assert.notEqual(planCsvImport(text,[]).digest,planCsvImport(text,[{id:'a',title:'Real',isrc:'USAAA2600001',duration_seconds:null}]).digest);
});

import {readFileSync} from 'node:fs';
test('catalog views do not invent genre/style, clearance or nonexistent master audio',()=>{
 for(const f of ['TrackSpreadsheetTable','TrackCardGrid']){const s=readFileSync(`components/catalog/${f}.tsx`,'utf8');assert.doesNotMatch(s,/primary_genre \|\| "Hip-Hop"|meta.style \|\| "Modern"/);assert.match(s,/t.audio_file_url &&/);assert.match(s,/disabled=\{!t.audio_file_url\}/);}
 const client=readFileSync('components/catalog/CatalogClient.tsx','utf8');assert.doesNotMatch(client,/100% Cleared/);
});
