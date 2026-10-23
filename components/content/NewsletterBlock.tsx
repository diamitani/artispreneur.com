"use client";

import { useState } from "react";
import { SponsorshipSlot } from "./AdSlot";

/**
 * Light-surface newsletter capture for content pages. Posts to the same
 * /api/newsletter/subscribe endpoint as the footer signup. This is the
 * number one monetization lane (newsletter sponsorships), so every blog
 * and news article carries it.
 */
export function NewsletterBlock({
  heading = "Get the Artispreneur Brief",
  body = "One email when new issues ship: the industry news that matters to independent artists, the data behind it, and one practical move to make this week. Unsubscribe any time.",
}: {
  heading?: string;
  body?: string;
}) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">(
    "idle",
  );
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
        setMessage("You are on the list.");
        setEmail("");
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      setState("error");
      setMessage(data?.error ?? "Could not save that. Try again in a moment.");
    } catch {
      setState("error");
      setMessage("Could not save that. Check your connection and try again.");
    }
  }

  return (
    <section className="my-10 rounded-ap border border-line bg-elevated p-6 sm:p-8">
      <h2 className="font-display text-2xl font-bold text-ink">{heading}</h2>
      <p className="mt-2 max-w-2xl text-ink-soft">{body}</p>
      <SponsorshipSlot />
      {state === "done" ? (
        <p className="mt-4 font-medium text-brand" role="status">
          {message}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-4 flex max-w-md gap-2">
          <label htmlFor="content-newsletter-email" className="sr-only">
            Email address
          </label>
          <input
            id="content-newsletter-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full min-w-0 rounded-full border border-line bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
          />
          <button
            type="submit"
            disabled={state === "sending"}
            className="shrink-0 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep disabled:opacity-60"
          >
            {state === "sending" ? "..." : "Sign up free"}
          </button>
        </form>
      )}
      {state === "error" && (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {message}
        </p>
      )}
    </section>
  );
}
