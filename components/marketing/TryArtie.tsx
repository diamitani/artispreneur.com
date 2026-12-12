"use client";

import { useRef, useState } from "react";
import Link from "next/link";

/**
 * "Try Artie" — the no-signup taste of the assistant on the homepage.
 * Posts to /api/chat with anonTrial: true (3 free messages/day per visitor,
 * free models only, no tools). At the cap it converts into a signup card.
 * This is the ungated first value the conversion research calls for:
 * a real answer before any form.
 */

type Msg = { role: "user" | "assistant"; content: string };

const STARTERS = [
  "How do I pitch my song to Spotify playlists?",
  "What should my EPK include?",
  "How do I split royalties with a producer?",
];

export function TryArtie() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const [capped, setCapped] = useState(false);
  const [notice, setNotice] = useState("");
  const [retryText, setRetryText] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy || capped) return;
    setBusy(true);
    setNotice("");
    setRetryText(null);
    const next: Msg[] = [...messages, { role: "user", content }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, anonTrial: true }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data?.code === "ANON_TRIAL_CAP") {
          setCapped(true);
          setLeft(0);
          setMessages(next);
          return;
        }
        setRetryText(content);
        setMessages([...next, { role: "assistant", content: data?.error ?? "The trial could not answer just now. Try again in a moment." }]);
        return;
      }
      // Parse the AI SDK UI-message stream: data: lines with text-delta parts.
      const reader = res.body?.getReader();
      if (!reader) throw new Error("no stream");
      const decoder = new TextDecoder();
      let buffer = "";
      let acc = "";
      let streamError = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const part = JSON.parse(payload) as { type?: string; delta?: string; errorText?: string };
            if (part.type === "error") {
              streamError =
                typeof part.errorText === "string" && part.errorText
                  ? part.errorText
                  : "The free trial model hit an error.";
              continue;
            }
            if (part.type === "text-delta" && typeof part.delta === "string") {
              acc += part.delta;
              const snapshot = acc;
              setMessages([...next, { role: "assistant", content: snapshot }]);
            }
          } catch {
            /* partial frame, ignore */
          }
        }
      }
      if (streamError || !acc.trim()) {
        // The server refunds failed trial messages, so do not spend the
        // client-side counter either; say so honestly with the next step.
        setRetryText(content);
        setMessages([
          ...next,
          {
            role: "assistant",
            content:
              (streamError || "The trial could not answer just now.") +
              " This one did not count against your 3 free messages. Try again in a moment, or create a free account: 20 free messages a day, no card needed.",
          },
        ]);
        return;
      }
      setLeft((prev) => (prev === null ? 2 : Math.max(0, prev - 1)));
      void fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "chat_trial_started", path: "/" }),
      }).catch(() => {});
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setRetryText(content);
        setMessages([...next, { role: "assistant", content: "The trial hit a connection problem. Try again in a moment." }]);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-ap border border-line bg-white p-5 shadow-ap">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="font-display text-xl">Try Artie, no signup</h3>
        <span className="text-xs font-semibold uppercase tracking-widest text-ink-soft">
          {capped ? "Trial used" : left !== null ? `${left} trial messages left` : "3 free trial messages"}
        </span>
      </div>
      <p className="mt-2 text-sm text-ink-soft">
        Start with a non-sensitive music-business question. No account, card or AI key needed for the trial. Available free models and daily limits apply.
      </p>

      <p className="mt-2 flex flex-wrap gap-4 text-xs font-semibold"><Link className="text-brand underline" href="/app/settings/keys#add-key">Bring your own key (BYOK)</Link><Link className="text-brand underline" href="/free-ai-key#gemini-steps">Free Google key instructions</Link></p>
      {messages.length > 0 && (
        <div className="mt-4 space-y-3" aria-live="polite">
          {messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
              <div
                className={
                  m.role === "user"
                    ? "inline-block max-w-[85%] rounded-ap bg-ink px-3 py-2 text-left text-sm text-white"
                    : "inline-block max-w-[92%] whitespace-pre-wrap rounded-ap border border-line bg-paper px-3 py-2 text-sm text-ink"
                }
              >
                {m.content || (busy && i === messages.length - 1 ? "Thinking..." : "")}
              </div>
            </div>
          ))}
        </div>
      )}

      {capped ? (
        <div className="mt-4 rounded-ap border border-brand bg-white p-4">
          <p className="text-sm font-semibold">That was the trial. Your free account keeps it going.</p>
          <p className="mt-1 text-sm text-ink-soft">
            20 free assistant messages a day, your plan and chats saved. Add your own key to use your provider quota instead. Provider limits and charges apply.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Link href="/signup?next=/app/home" className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white">
              Create my free account
            </Link>
            <Link href="/free-ai-key" className="rounded-ap border border-line px-4 py-2 text-sm font-semibold">
              How the free key works
            </Link>
          </div>
        </div>
      ) : (
        <>
          {messages.length === 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {STARTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void send(s)}
                  className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:border-brand"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
          >
            <input data-clarity-mask="true"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about playlists, EPKs, royalties, sync..."
              className="min-w-0 flex-1 rounded-ap border border-line bg-white px-3 py-2 text-sm"
              disabled={busy}
              aria-label="Ask Artie a question"
            />
            <button type="submit" disabled={busy || !input.trim()} className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {busy ? "Asking..." : "Ask"}
            </button>
          </form>
          {retryText && !busy && (
            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                onClick={() => void send(retryText)}
                className="rounded-ap border border-brand px-3.5 py-1.5 text-xs font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
              >
                Try again
              </button>
              <span className="text-xs text-ink-soft">Your last message was not counted.</span>
            </div>
          )}
          {notice && <p className="mt-2 text-sm">{notice}</p>}
        </>
      )}
    </div>
  );
}

