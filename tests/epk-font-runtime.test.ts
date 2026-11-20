import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderEpkPdf} from '../lib/epk/pdf';

test('gallery PDF embeds fonts without hanging on script-disabled pages', {timeout:10000}, async()=>{
 const pdf=await renderEpkPdf('<!doctype html><html><head></head><body><div class="view gallery-intro" id="general" style="font-family:Georgia,serif;font-size:56px">Paper gallery</div></body></html>');
 assert.equal(pdf.subarray(0,4).toString(),'%PDF');
 assert.match(pdf.toString('latin1'),/Caladea-Regular/);
});
