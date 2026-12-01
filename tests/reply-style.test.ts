import test from "node:test";
import assert from "node:assert/strict";
import type { UIMessageChunk } from "ai";
import { checkReplyStyle, plainHeadings, withPlainHeadings } from "../lib/agent/reply-style";
import { SYSTEM_PROMPT } from "../lib/agent/system-prompt";

test("heading lines become bold lines; everything else is untouched", () => {
  assert.equal(plainHeadings("## Next steps\nPitch Friday."), "**Next steps**\nPitch Friday.");
  assert.equal(plainHeadings("### **Budget** ###"), "**Budget**");
  assert.equal(plainHeadings("Post with #newmusic and #indie."), "Post with #newmusic and #indie.");
  assert.equal(plainHeadings("#hashtag first"), "#hashtag first");
  assert.equal(plainHeadings("1. Step one\n2. Step two"), "1. Step one\n2. Step two");
  assert.equal(plainHeadings("    # indented code"), "    # indented code");
  assert.equal(plainHeadings("##\nText"), "\nText");
});

test("code fences keep their headings", () => {
  const fenced = "Here:\n```md\n# Title in a file\n```\n## After";
  assert.equal(plainHeadings(fenced), "Here:\n```md\n# Title in a file\n```\n**After**");
});

async function stream(deltas: string[], id = "t1") {
  const chunks: UIMessageChunk[] = [
    { type: "text-start", id },
    ...deltas.map((delta) => ({ type: "text-delta" as const, id, delta })),
    { type: "text-end", id },
  ];
  const source = new ReadableStream<UIMessageChunk>({ start(c) { chunks.forEach((x) => c.enqueue(x)); c.close(); } });
  const reader = source.pipeThrough(withPlainHeadings()).getReader();
  const out: UIMessageChunk[] = [];
  for (;;) { const { done, value } = await reader.read(); if (done) break; out.push(value); }
  return out;
}

const textOf = (chunks: UIMessageChunk[]) =>
  chunks.map((c) => (c.type === "text-delta" ? c.delta : "")).join("");

test("streaming: a heading split across chunks is still converted", async () => {
  const out = await stream(["Sure thing.\n#", "# Wha", "t to do\nSend it", " Friday."]);
  assert.equal(textOf(out), "Sure thing.\n**What to do**\nSend it Friday.");
});

test("streaming: a heading at the very end is flushed before text-end", async () => {
  const out = await stream(["Done.\n## Last"]);
  assert.equal(textOf(out), "Done.\n**Last**");
  const endIdx = out.findIndex((c) => c.type === "text-end");
  const lastDelta = out.map((c) => c.type).lastIndexOf("text-delta");
  assert.ok(lastDelta < endIdx, "all text arrives before text-end");
});

test("streaming: ordinary text streams through as it arrives", async () => {
  const out = await stream(["Pitch ", "the curator ", "this week."]);
  assert.equal(textOf(out), "Pitch the curator this week.");
  assert.ok(out.filter((c) => c.type === "text-delta").length >= 3, "not held back until the end");
});

test("checkReplyStyle flags headings, filler and restating the request", () => {
  const ask = "How do I get my new single on Spotify editorial playlists before release?";
  const codes = (reply: string) => checkReplyStyle(ask, reply).map((i) => i.code);
  assert.deepEqual(codes("## Steps\nPitch in Spotify for Artists."), ["heading"]);
  assert.deepEqual(codes("Great question! Pitch it in Spotify for Artists."), ["filler_opener"]);
  assert.deepEqual(codes("You want to know how to get your single on editorial playlists. Pitch it."), ["restates_prompt"]);
  assert.deepEqual(
    codes("Get your new single on Spotify editorial playlists before release. Pitch it."),
    ["restates_prompt"],
  );
  assert.deepEqual(
    codes("Pitch it in Spotify for Artists at least 7 days before it comes out. Do that today."),
    [],
  );
});

test("the system prompt keeps the chat style rules", () => {
  assert.match(SYSTEM_PROMPT, /How you talk in chat/);
  assert.match(SYSTEM_PROMPT, /Never restate or summarize their message/);
  assert.match(SYSTEM_PROMPT, /Never use Markdown headings/);
  assert.match(SYSTEM_PROMPT, /End with one clear next step/);
  assert.doesNotMatch(SYSTEM_PROMPT, /use formatting \(short lists, bold labels\)/);
});
