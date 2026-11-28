import test from "node:test";
import assert from "node:assert/strict";
import type { UIMessageChunk } from "ai";
import { stripUnexecutedToolSyntax, withToolSyntaxGuard } from "../lib/agent/tool-syntax-guard";
import { EMPTY_REPLY_NOTICE, withEmptyReplyNotice } from "../lib/agent/empty-reply";

test("strips XML tool-call envelopes and keeps the real answer", () => {
  const leaked = `Here is your checklist.\n<tool_call>{"name": "create_document", "arguments": {"title": "EIN"}}</tool_call>\nReview the IRS page next.`;
  assert.equal(stripUnexecutedToolSyntax(leaked), "Here is your checklist.\n\nReview the IRS page next.");
});

test("strips an unclosed envelope to the end of the reply", () => {
  const leaked = `Before.\n<tool_call>{"name": "read_url", "arguments": {"url": "https://www.irs.gov/"}}`;
  assert.equal(stripUnexecutedToolSyntax(leaked), "Before.");
});

test("strips python_tag and to=functions. envelopes", () => {
  assert.equal(stripUnexecutedToolSyntax(`A\n<|python_tag|>{"name":"x","arguments":{}}`), "A");
  assert.equal(stripUnexecutedToolSyntax(`A\nto=functions.read_url {"url": "https://x"}\nB`), "A\nB");
});

test("strips bare JSON tool calls but keeps ordinary JSON and code fences", () => {
  const leaked = `Result:\n{"name": "create_document", "arguments": {"title": "x", "body": "y"}}\nDone.`;
  assert.equal(stripUnexecutedToolSyntax(leaked), "Result:\nDone.");
  const legit = `Config:\n{"name": "Cedar Vale", "genre": "folk"}`;
  assert.equal(stripUnexecutedToolSyntax(legit), legit);
  const fenced = "Example:\n```json\n{\"name\": \"create_document\", \"arguments\": {}}\n```";
  assert.equal(stripUnexecutedToolSyntax(fenced), fenced);
});

test("a reply that is only leaked tool syntax becomes empty", () => {
  assert.equal(stripUnexecutedToolSyntax(`{"tool_calls": [{"name": "read_url", "arguments": {"url": "x"}}]}`), "");
});

async function guard(chunks: UIMessageChunk[]) {
  const source = new ReadableStream<UIMessageChunk>({ start(c) { chunks.forEach(x => c.enqueue(x)); c.close(); } });
  const output: UIMessageChunk[] = [];
  const reader = source.pipeThrough(withToolSyntaxGuard()).pipeThrough(withEmptyReplyNotice()).getReader();
  for (;;) { const {done,value} = await reader.read(); if (done) break; output.push(value); }
  return output;
}

test("stream guard suppresses an envelope split across chunks", async () => {
  const out = await guard([
    {type:"text-delta",id:"a",delta:"Answer. <tool"},
    {type:"text-delta",id:"a",delta:"_call>{\"name\":\"x\",\"arguments\":{}}</tool"},
    {type:"text-delta",id:"a",delta:"_call> After."},
    {type:"finish"},
  ] as UIMessageChunk[]);
  const text = out.filter(c => c.type === "text-delta").map(c => (c as {delta:string}).delta).join("");
  assert.equal(text, "Answer.  After.");
});

test("stream guard passes normal text through", async () => {
  const out = await guard([
    {type:"text-delta",id:"a",delta:"Hello artist."},
    {type:"finish"},
  ] as UIMessageChunk[]);
  const text = out.filter(c => c.type === "text-delta").map(c => (c as {delta:string}).delta).join("");
  assert.equal(text, "Hello artist.");
});

test("a fully suppressed reply still gets the empty-reply notice", async () => {
  const out = await guard([
    {type:"text-delta",id:"a",delta:"<tool_call>{\"name\":\"x\"}</tool_call>"},
    {type:"finish"},
  ] as UIMessageChunk[]);
  assert.ok(out.some(c => c.type === "text-delta" && (c as {delta:string}).delta === EMPTY_REPLY_NOTICE));
});
