import test from "node:test";
import assert from "node:assert/strict";
import type { UIMessageChunk } from "ai";
import { EMPTY_REPLY_NOTICE, withEmptyReplyNotice } from "../lib/agent/empty-reply";
import { createArtispreneurAdapter } from "../lib/agent/adapter";

async function transform(chunks: UIMessageChunk[]) {
  const source = new ReadableStream<UIMessageChunk>({ start(c) { chunks.forEach(x => c.enqueue(x)); c.close(); } });
  const output: UIMessageChunk[] = [];
  const reader = source.pipeThrough(withEmptyReplyNotice()).getReader();
  for (;;) { const {done,value} = await reader.read(); if (done) break; output.push(value); }
  return output;
}

test("normal finish with no answer produces a visible notice before finish", async () => {
  const output = await transform([{type:"start"}, {type:"finish",finishReason:"length"}]);
  assert.equal(output.at(-1)?.type, "finish");
  assert.ok(output.some(c => c.type === "text-delta" && c.delta === EMPTY_REPLY_NOTICE));
});

test("text, errors and cancellation never get a misleading empty notice", async () => {
  for (const chunk of [
    {type:"text-delta",id:"a",delta:"answer"},
    {type:"error",errorText:"unavailable"},
    {type:"abort"},
  ] as UIMessageChunk[]) {
    const output = await transform([chunk,{type:"finish"}]);
    assert.equal(output.length,2);
  }
});

test("client guards empty SSE without relying on server notice and preserves tool receipts", async () => {
  const original = globalThis.fetch;
  try {
    for (const chunks of [[],[{type:"tool-input-available",toolCallId:"t",toolName:"save",input:{}}]]) {
      globalThis.fetch = async () => new Response(chunks.map(c => "data: " + JSON.stringify(c) + "\n\n").join("") + "data: [DONE]\n\n",{headers:{"content-type":"text/event-stream"}});
      const adapter = createArtispreneurAdapter();
      const replies = [];
      for await (const reply of (adapter.run({messages:[],abortSignal:new AbortController().signal} as never) as AsyncGenerator<{content: {type:string;text?:string}[]} >)) replies.push(reply);
      const final = replies.at(-1)!;
      assert.deepEqual(final.content[0].type, chunks.length ? "tool-call" : "text");
      assert.equal(final.content.at(-1)?.text, EMPTY_REPLY_NOTICE);
    }
  } finally { globalThis.fetch = original; }
});

test("tool-only completion keeps its receipt and adds an honest missing-final-answer notice", async () => {
 const tool = {type:"tool-input-available",toolCallId:"t",toolName:"save",input:{}} as UIMessageChunk;
 const output = await transform([tool, {type:"finish"}]);
 assert.equal(output[0],tool);
 assert.ok(output.some(c => c.type === "text-delta" && c.delta === EMPTY_REPLY_NOTICE));
});

test("a saved document in the final step turns the notice into a receipt", async () => {
 const saved = {type:"tool-output-available",toolCallId:"t",output:{saved:true,item_id:"i1",title:"QA Test Artist - Brand Guidelines"}} as UIMessageChunk;
 const output = await transform([saved, {type:"finish"}]);
 assert.ok(output.some(c => c.type === "text-delta" && c.delta === 'Saved "QA Test Artist - Brand Guidelines" as a draft.'));
 assert.ok(!output.some(c => c.type === "text-delta" && c.delta === EMPTY_REPLY_NOTICE));
});

test("a save without a title still gets a receipt, not the error notice", async () => {
 const saved = {type:"tool-output-available",toolCallId:"t",output:{saved:true,item_id:"i1"}} as UIMessageChunk;
 const output = await transform([saved, {type:"finish"}]);
 assert.ok(output.some(c => c.type === "text-delta" && c.delta === "Saved as a draft."));
});

test("a failed save is not a receipt: the honest notice stands", async () => {
 const failed = {type:"tool-output-available",toolCallId:"t",output:{saved:false,error:"no Library save confirmed"}} as UIMessageChunk;
 const output = await transform([failed, {type:"finish"}]);
 assert.ok(output.some(c => c.type === "text-delta" && c.delta === EMPTY_REPLY_NOTICE));
});

test("a receipt from an earlier step does not excuse an empty final step", async () => {
 const saved = {type:"tool-output-available",toolCallId:"t",output:{saved:true,item_id:"i1",title:"Old Doc"}} as UIMessageChunk;
 const nextStep = {type:"start-step"} as UIMessageChunk;
 const output = await transform([saved, nextStep, {type:"finish"}]);
 assert.ok(output.some(c => c.type === "text-delta" && c.delta === EMPTY_REPLY_NOTICE));
});

test("visible text alongside a save stays untouched", async () => {
 const saved = {type:"tool-output-available",toolCallId:"t",output:{saved:true,item_id:"i1",title:"Doc"}} as UIMessageChunk;
 const text = {type:"text-delta",id:"a",delta:"Here it is."} as UIMessageChunk;
 const output = await transform([saved, text, {type:"finish"}]);
 assert.equal(output.length,3);
});
