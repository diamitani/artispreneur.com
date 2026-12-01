import test from "node:test";
import assert from "node:assert/strict";
import type { UIMessageChunk } from "ai";
import { createFallbackUIMessageStream } from "../lib/ai/free-stream-fallback";

async function collectChunks(stream: ReadableStream<UIMessageChunk>): Promise<UIMessageChunk[]> {
  const reader = stream.getReader();
  const out: UIMessageChunk[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    out.push(value);
  }
  return out;
}

function streamOf(chunks: UIMessageChunk[]): ReadableStream<UIMessageChunk> {
  return new ReadableStream<UIMessageChunk>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
}

test("falls back to the second free model when the first emits a provider error before output", async () => {
  const failed: Array<{ modelId: string; err: string }> = [];
  let terminalCalled = false;

  const stream = createFallbackUIMessageStream({
    candidates: [
      { modelId: "openrouter/google/gemma-4-31b-it:free" },
      { modelId: "openrouter/nvidia/nemotron-3-ultra-550b-a55b:free" },
    ],
    startStream: (candidate) => {
      if (candidate.modelId.includes("gemma")) {
        return streamOf([
          { type: "start" },
          { type: "start-step" },
          { type: "error", errorText: "Failed after 3 attempts. Provider returned error" },
        ]);
      }
      return streamOf([
        { type: "start" },
        { type: "start-step" },
        { type: "text-start", id: "t1" },
        { type: "text-delta", id: "t1", delta: "Hello from fallback" },
        { type: "text-end", id: "t1" },
        { type: "finish-step" },
        { type: "finish", finishReason: "stop" },
      ]);
    },
    onCandidateFailed: (candidate, err) => {
      failed.push({ modelId: candidate.modelId, err });
    },
    onTerminalError: () => {
      terminalCalled = true;
      return "should not happen";
    },
  });

  const chunks = await collectChunks(stream);
  assert.equal(terminalCalled, false);
  assert.equal(failed.length, 1);
  assert.equal(failed[0]?.modelId, "openrouter/google/gemma-4-31b-it:free");
  assert.match(failed[0]?.err ?? "", /Failed after 3 attempts/);
  assert.equal(chunks.some((c) => c.type === "error"), false);
  const text = chunks
    .filter((c): c is Extract<UIMessageChunk, { type: "text-delta" }> => c.type === "text-delta")
    .map((c) => c.delta)
    .join("");
  assert.equal(text, "Hello from fallback");
});

test("emits a single friendly retry error when every free model candidate fails", async () => {
  const failedModels: string[] = [];
  let refunds = 0;

  const stream = createFallbackUIMessageStream({
    candidates: [
      { modelId: "openrouter/google/gemma-4-31b-it:free" },
      { modelId: "openrouter/google/gemma-4-26b-a4b-it:free" },
    ],
    startStream: () =>
      streamOf([
        { type: "start" },
        { type: "error", errorText: "Failed after 3 attempts. Provider returned error" },
      ]),
    onCandidateFailed: (candidate) => {
      failedModels.push(candidate.modelId);
    },
    onTerminalError: () => {
      refunds++;
      return "The free model could not answer just now. Your message was not counted — click Retry or try again in a moment.";
    },
  });

  const chunks = await collectChunks(stream);
  assert.deepEqual(failedModels, [
    "openrouter/google/gemma-4-31b-it:free",
    "openrouter/google/gemma-4-26b-a4b-it:free",
  ]);
  assert.equal(refunds, 1);
  const errors = chunks.filter((c): c is Extract<UIMessageChunk, { type: "error" }> => c.type === "error");
  assert.equal(errors.length, 1);
  assert.match(errors[0].errorText, /click Retry or try again in a moment/);
});
