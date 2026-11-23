import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderEpkPdf} from '../lib/epk/pdf';

test('gallery PDF embeds fonts without hanging on script-disabled pages', {timeout:10000}, async()=>{
 const pdf=await renderEpkPdf('<!doctype html><html><head></head><body><div class="view gallery-intro" id="general" style="font-family:Georgia,serif;font-size:56px">Paper gallery</div></body></html>');
 assert.equal(pdf.subarray(0,4).toString(),'%PDF');
 assert.match(pdf.toString('latin1'),/Caladea-Regular/);
});


test('one-sheet print stays one page across design families', {timeout:30000}, async()=>{
 const {PDFDocument}=await import('pdf-lib');
 const {executeEpkKitPipeline}=await import('../lib/epk/epk-kit');
 const {FULL_ARTIST}=await import('./epk/fixtures');
 for(const family of ['midnight-editorial','paper-gallery','signal-poster'] as const){
  const pkg=await executeEpkKitPipeline({...FULL_ARTIST,creativeBrief:{family}},'one_sheeter');
  const pdf=await renderEpkPdf(pkg.pdfPrintableHtml);
  assert.equal((await PDFDocument.load(pdf)).getPageCount(),1,family);
  assert.match(pkg.pdfPrintableHtml,/data-epk-template="one_sheeter"/);
  assert.doesNotMatch(pkg.htmlOutput,/Popular tracks<\/h3>/);
 }
});
