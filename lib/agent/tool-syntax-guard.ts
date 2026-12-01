import type { UIMessageChunk } from "ai";

/**
 * Free-pool models sometimes emit a tool call as literal reply text instead of
 * executing it: XML envelopes (<tool_call>{...}</tool_call>), Llama-style
 * <|python_tag|>{...}, OpenAI-style to=functions.name {...}, or a bare JSON
 * object with tool-call keys. The artist then sees raw syntax instead of an
 * answer (QA ledger: get-ein, Nov 20). These envelopes are never legitimate
 * user-facing content, so they are stripped from the visible stream and from
 * the persisted reply. Code-fenced segments are left untouched.
 */

interface Marker {
  start: string;
  /** Exact closing string, "\n" for to=functions., or null for end-of-block. */
  end: string | null;
}

const MARKERS: Marker[] = [
  { start: "<tool_call>", end: "</tool_call>" },
  { start: "<tool_calls>", end: "</tool_calls>" },
  { start: "<function=", end: "</function>" },
  { start: "<|python_tag|>", end: null },
  { start: "to=functions.", end: "\n" },
];

const LONGEST_START = Math.max(...MARKERS.map(m => m.start.length));

/** Strip unexecuted tool-call envelopes from a complete reply text. */
export function stripUnexecutedToolSyntax(text: string): string {
  return text
    .split(/(```[\s\S]*?(?:```|$))/g)
    .map((segment, i) => (i % 2 === 1 ? segment : stripEnvelopes(segment)))
    .join("")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function stripEnvelopes(segment: string): string {
  let out = segment;
  for (const m of MARKERS) {
    for (;;) {
      const startIdx = out.indexOf(m.start);
      if (startIdx === -1) break;
      if (m.end === null) {
        // Suppress to a blank line or the end of the segment.
        const rest = out.slice(startIdx + m.start.length);
        const blank = rest.indexOf("\n\n");
        out = out.slice(0, startIdx) + (blank === -1 ? "" : rest.slice(blank));
        continue;
      }
      const endIdx = out.indexOf(m.end, startIdx + m.start.length);
      out = endIdx === -1 ? out.slice(0, startIdx) : out.slice(0, startIdx) + out.slice(endIdx + m.end.length);
    }
  }
  return stripJsonToolCalls(out);
}

/** Remove bare (non-fenced) JSON objects that carry tool-call keys. */
function stripJsonToolCalls(text: string): string {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === "{") {
      const end = balancedJsonEnd(text, i);
      if (end !== -1) {
        const candidate = text.slice(i, end);
        if (isToolCallJson(candidate)) {
          i = end;
          // Swallow one trailing newline so no blank gap remains.
          if (text[i] === "\n") i++;
          continue;
        }
      }
    }
    out += ch;
    i++;
  }
  return out;
}

/** End index (exclusive) of the balanced JSON object starting at `start`, or -1. */
function balancedJsonEnd(text: string, start: number): number {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

function isToolCallJson(candidate: string): boolean {
  try {
    const parsed = JSON.parse(candidate) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return false;
    if (Array.isArray(parsed.tool_calls)) return true;
    if (typeof parsed.name === "string" && ("arguments" in parsed || "parameters" in parsed || "input" in parsed)) return true;
    if (typeof parsed.tool === "string" && ("args" in parsed || "arguments" in parsed || "input" in parsed || "parameters" in parsed)) return true;
    return false;
  } catch {
    return false;
  }
}

/**
 * Streaming guard: suppress text-delta content that forms an unexecuted
 * tool-call envelope. Holds back at most LONGEST_START-1 trailing characters
 * so a marker split across chunks is still caught. If the whole reply is
 * suppressed, withEmptyReplyNotice (piped after this) still adds its notice.
 */
export function withToolSyntaxGuard(): TransformStream<UIMessageChunk, UIMessageChunk> {
  const blocks = new Map<string, { holdback: string; suppressing: Marker | null }>();
  const stateFor = (id: string) => {
    let s = blocks.get(id);
    if (!s) {
      s = { holdback: "", suppressing: null };
      blocks.set(id, s);
    }
    return s;
  };
  return new TransformStream({
    transform(chunk, controller) {
      if (chunk.type !== "text-delta") {
        if (chunk.type === "finish" || chunk.type === "abort") blocks.clear();
        controller.enqueue(chunk);
        return;
      }
      const s = stateFor(chunk.id);
      s.holdback += chunk.delta;
      let emit = "";
      for (;;) {
        if (s.suppressing) {
          const m = s.suppressing;
          if (m.end === null) {
            // End-of-block marker: drop everything until the block closes.
            s.holdback = "";
            break;
          }
          const endIdx = s.holdback.indexOf(m.end);
          if (endIdx === -1) {
            // Keep a tail in case the end marker straddles chunks.
            s.holdback = s.holdback.slice(-(m.end.length - 1));
            break;
          }
          s.holdback = s.holdback.slice(endIdx + m.end.length);
          s.suppressing = null;
          continue;
        }
        // Earliest start marker in the holdback.
        let hitIdx = -1;
        let hit: Marker | null = null;
        for (const m of MARKERS) {
          const idx = s.holdback.indexOf(m.start);
          if (idx !== -1 && (hitIdx === -1 || idx < hitIdx)) {
            hitIdx = idx;
            hit = m;
          }
        }
        if (hit && hitIdx !== -1) {
          emit += s.holdback.slice(0, hitIdx);
          s.holdback = s.holdback.slice(hitIdx + hit.start.length);
          s.suppressing = hit;
          continue;
        }
        // No marker: emit everything except a trailing partial-marker prefix.
        let keep = 0;
        for (let len = Math.min(LONGEST_START - 1, s.holdback.length); len > 0; len--) {
          const tail = s.holdback.slice(-len);
          if (MARKERS.some(m => m.start.startsWith(tail))) {
            keep = len;
            break;
          }
        }
        emit += s.holdback.slice(0, s.holdback.length - keep);
        s.holdback = s.holdback.slice(s.holdback.length - keep);
        break;
      }
      if (emit) controller.enqueue({ type: "text-delta", id: chunk.id, delta: emit });
    },
    flush(controller) {
      blocks.forEach((s, id) => {
        if (!s.suppressing && s.holdback) {
          controller.enqueue({ type: "text-delta", id, delta: s.holdback });
        }
      });
      blocks.clear();
    },
  });
}
