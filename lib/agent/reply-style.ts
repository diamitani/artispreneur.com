import type { UIMessageChunk } from "ai";

/**
 * Chat replies should read like a manager talking to an artist, not a
 * formatted report. Two pieces live here:
 *
 * 1. plainHeadings / withPlainHeadings: a safety net for models that ignore
 *    the "no headings in chat" rule (free-pool models often do). Markdown
 *    heading lines ("## Next steps") become a bold line ("**Next steps**").
 *    Code fences, hashtags (#newmusic) and everything else pass through
 *    untouched. Saved documents are not affected: this only runs on the
 *    visible chat text.
 * 2. checkReplyStyle: a deterministic checker used by tests and evals to flag
 *    replies that use headings, open with filler, or restate the artist's
 *    message back to them instead of answering it.
 */

type Decision = "undecided" | "fence" | "heading" | "text";

interface LineState {
  mode: "start" | "heading" | "pass";
  buf: string;
  inFence: boolean;
}

function newState(): LineState {
  return { mode: "start", buf: "", inFence: false };
}

/** Decide what a line is from its first characters (no newline in `buf`). */
function decideLineStart(buf: string, inFence: boolean): Decision {
  if (/^ {0,3}(```|~~~)/.test(buf)) return "fence";
  if (/^ {0,3}(`{1,2}|~{1,2})?$/.test(buf)) return "undecided";
  if (inFence) return "text";
  if (/^ {0,3}#{1,6}[ \t]/.test(buf)) return "heading";
  if (/^ {0,3}#{1,6}$/.test(buf)) return "undecided";
  return "text";
}

/** "## **Next steps** ##" -> "**Next steps**". An empty heading becomes "". */
function headingToBold(line: string): string {
  const text = line
    .replace(/^ {0,3}#{1,6}[ \t]+/, "")
    .replace(/[ \t]+#+[ \t]*$/, "")
    .trim()
    .replace(/^(\*\*|__)(.*)\1$/, "$2")
    .trim();
  return text ? `**${text}**` : "";
}

function feed(s: LineState, text: string): string {
  let out = "";
  for (const ch of text) {
    if (s.mode === "pass") {
      out += ch;
      if (ch === "\n") s.mode = "start";
      continue;
    }
    if (s.mode === "heading") {
      if (ch === "\n") {
        out += `${headingToBold(s.buf)}\n`;
        s.buf = "";
        s.mode = "start";
      } else {
        s.buf += ch;
      }
      continue;
    }
    // Line start: hold the first few characters until the line type is known.
    if (ch === "\n") {
      // A bare "##" line is an empty heading: drop the marks, keep the break.
      out += `${isBareHeading(s.buf, s.inFence) ? "" : s.buf}\n`;
      s.buf = "";
      continue;
    }
    s.buf += ch;
    const decision = decideLineStart(s.buf, s.inFence);
    if (decision === "undecided") continue;
    if (decision === "heading") {
      s.mode = "heading";
      continue;
    }
    if (decision === "fence") s.inFence = !s.inFence;
    out += s.buf;
    s.buf = "";
    s.mode = "pass";
  }
  return out;
}

function isBareHeading(buf: string, inFence: boolean): boolean {
  return !inFence && /^ {0,3}#{1,6}$/.test(buf);
}

function drain(s: LineState): string {
  const rest = s.mode === "heading" ? headingToBold(s.buf) : s.mode === "start" && !isBareHeading(s.buf, s.inFence) ? s.buf : "";
  s.buf = "";
  s.mode = "start";
  return rest;
}

/** Convert Markdown heading lines in a complete reply to bold lines. */
export function plainHeadings(text: string): string {
  const s = newState();
  return feed(s, text) + drain(s);
}

/**
 * Streaming version of plainHeadings. Holds back at most one line start (or
 * one short heading line) per text block, so text still streams as it comes.
 */
export function withPlainHeadings(): TransformStream<UIMessageChunk, UIMessageChunk> {
  const blocks = new Map<string, LineState>();
  const stateFor = (id: string) => {
    let s = blocks.get(id);
    if (!s) {
      s = newState();
      blocks.set(id, s);
    }
    return s;
  };
  return new TransformStream({
    transform(chunk, controller) {
      if (chunk.type === "text-delta") {
        const emit = feed(stateFor(chunk.id), chunk.delta);
        if (emit) controller.enqueue({ type: "text-delta", id: chunk.id, delta: emit });
        return;
      }
      if (chunk.type === "text-end") {
        const s = blocks.get(chunk.id);
        if (s) {
          const rest = drain(s);
          if (rest) controller.enqueue({ type: "text-delta", id: chunk.id, delta: rest });
          blocks.delete(chunk.id);
        }
      }
      controller.enqueue(chunk);
    },
    flush(controller) {
      blocks.forEach((s, id) => {
        const rest = drain(s);
        if (rest) controller.enqueue({ type: "text-delta", id, delta: rest });
      });
      blocks.clear();
    },
  });
}

export type ReplyStyleIssueCode = "heading" | "filler_opener" | "restates_prompt";

export interface ReplyStyleIssue {
  code: ReplyStyleIssueCode;
  detail: string;
}

const FILLER_OPENER =
  /^(great|good|excellent|awesome|fantastic) question\b|^(absolutely|certainly|of course|sure thing|definitely)\b[!,.]|^i('d| would) (be )?(happy|glad|love) to\b|^happy to help\b|^what a (great|good)\b/i;

const RESTATE_OPENER =
  /^(so,? )?(you('re| are)|you've|you have) (asking|asked|looking|wanting|wondering)\b|^(so,? )?you (want|would like|need|asked|are asking)( me)? to\b|^(so,? )?you('d| would) like( me)? to\b|^it (sounds|seems) like you('re| are)? (asking|looking|wanting|wondering)\b|^to answer your question\b|^your question (is|was)\b|^you asked\b/i;

const STOP = new Set([
  "the", "and", "for", "with", "that", "this", "what", "how", "can", "you", "your", "are", "was",
  "about", "from", "have", "has", "into", "just", "want", "need", "should", "would", "could",
  "does", "did", "not", "but", "any", "get", "got", "its", "it's", "i'm", "my", "me", "do",
]);

function contentWords(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9']+/g) ?? []).filter((w) => w.length >= 3 && !STOP.has(w));
}

function stripFences(text: string): string {
  return text.replace(/```[\s\S]*?(```|$)/g, "");
}

function firstSentence(text: string): string {
  const trimmed = text.replace(/^\s*(\*\*[^*]+\*\*\s*)?/, "").trim();
  const end = trimmed.search(/[.!?](\s|$)|\n/);
  return end === -1 ? trimmed : trimmed.slice(0, end + 1);
}

/**
 * Flag robotic chat habits. Deterministic and cheap, so it can run on every
 * eval case. It does not judge helpfulness; the eval grader rubric does that.
 */
export function checkReplyStyle(userText: string, reply: string): ReplyStyleIssue[] {
  const issues: ReplyStyleIssue[] = [];
  const prose = stripFences(reply);
  const heading = prose.match(/^ {0,3}#{1,6}[ \t]+.*$/m);
  if (heading) issues.push({ code: "heading", detail: `Markdown heading in chat: "${heading[0].trim().slice(0, 60)}"` });

  const opening = firstSentence(prose);
  if (FILLER_OPENER.test(opening)) issues.push({ code: "filler_opener", detail: `Opens with filler: "${opening.slice(0, 60)}"` });

  if (RESTATE_OPENER.test(opening)) {
    issues.push({ code: "restates_prompt", detail: `Opens by restating the request: "${opening.slice(0, 80)}"` });
  } else {
    const asked = Array.from(new Set(contentWords(userText)));
    if (asked.length >= 5) {
      const said = new Set(contentWords(opening));
      const overlap = asked.filter((w) => said.has(w)).length / asked.length;
      if (overlap >= 0.8) {
        issues.push({ code: "restates_prompt", detail: `First sentence repeats ${Math.round(overlap * 100)}% of the request's words: "${opening.slice(0, 80)}"` });
      }
    }
  }
  return issues;
}
