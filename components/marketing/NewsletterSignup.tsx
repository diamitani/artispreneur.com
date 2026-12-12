"use client";

import { useState } from "react";

/**
 * Public newsletter signup (migration 027). Used in the marketing footer.
 * No welcome email is promised; the success state only confirms the address
 * is on the list.
 */
export function NewsletterSignup() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "sending" || state === "done") return;
    setState("sending");
    setMessage("");
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        setState("done");
        setMessage("You're on the list.");
        setEmail("");
        return;
      }
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setState("error");
      setMessage(data?.error ?? "Could not save that. Try again in a moment.");
    } catch {
      setState("error");
      setMessage("Could not save that. Check your connection and try again.");
    }
  }

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8f897c]">Newsletter</p>
      <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#b9b3a6]">
        Get the Artispreneur Brief by email when new issues ship. Unsubscribe any time.
      </p>
      {state === "done" ? (
        <p className="mt-4 text-sm text-gold" role="status">
          {message}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-4 flex max-w-xs gap-2">
          <label htmlFor="newsletter-email" className="sr-only">
            Email address
          </label>
          <input data-clarity-mask="true"
            id="newsletter-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full min-w-0 rounded-md border border-[rgba(255,255,255,0.18)] bg-transparent px-3 py-2 text-sm text-[#d9d4c9] placeholder:text-[#6f6a5e] focus:border-gold focus:outline-none"
          />
          <button
            type="submit"
            disabled={state === "sending"}
            className="shrink-0 rounded-md bg-gold px-4 py-2 text-sm font-semibold text-[#141414] transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {state === "sending" ? "…" : "Sign up"}
          </button>
        </form>
      )}
      {state === "error" && (
        <p className="mt-2 text-sm text-[#e0a1a1]" role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
