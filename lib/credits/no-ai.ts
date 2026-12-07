/**
 * What the agent says when it can't spend AI for this artist. Never a dead
 * end: every response names the free path (tools that need no AI) plus the
 * paid ways to continue. The chat UI renders `actions` as buttons.
 */
import { NextResponse } from "next/server";

export type NoAiCode = "needs_key" | "insufficient_credits" | "free_pool_exhausted";

export interface NoAiAction {
  label: string;
  href: string;
  kind: "buy" | "key" | "upgrade" | "free";
}

const FREE: NoAiAction = { label: "Use free tools (no AI needed)", href: "/app/shop", kind: "free" };
const BUY: NoAiAction = { label: "Buy credits", href: "/app/settings?tab=credits", kind: "buy" };
const KEY: NoAiAction = { label: "Add your own AI key", href: "/app/settings?tab=credits#byok", kind: "key" };
const UPGRADE: NoAiAction = { label: "All-Access: every skill and download, $9.99/mo", href: "/pricing", kind: "upgrade" };

export const NO_AI_COPY: Record<NoAiCode, { message: string; actions: NoAiAction[] }> = {
  insufficient_credits: {
    message: "You're out of AI credits. Your files, EPKs, contacts and free tools still work. Add credits or your own AI key to keep chatting with your team.",
    actions: [BUY, KEY, UPGRADE, FREE],
  },
  free_pool_exhausted: {
    message: "Today's free AI is used up across Artispreneur, and it resets at 00:00 UTC. Your free credits are safe. To keep going now, add credits or your own AI key.",
    actions: [BUY, KEY, FREE],
  },
  needs_key: {
    message: "AI chat needs credits or your own AI key. Your free tools work without either.",
    actions: [KEY, BUY, FREE],
  },
};

export function noAiResponse(code: NoAiCode): NextResponse {
  const { message, actions } = NO_AI_COPY[code];
  return NextResponse.json({ error: message, code, actions }, { status: 402, headers: { "Cache-Control": "no-store" } });
}
