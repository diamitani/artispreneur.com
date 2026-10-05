"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle, SpinnerGap } from "@phosphor-icons/react";

type State = "idle" | "sending" | "pending" | "claimed";

/**
 * "Is this you?" box on an unclaimed artist page. Signed-out visitors are sent
 * to log in and come straight back here. An email match claims instantly;
 * otherwise we ask how to verify them and queue it for review.
 */
export default function ClaimListingPanel({ slug, name, signedIn }: { slug: string; name: string; signedIn: boolean }) {
  const [message, setMessage] = useState("");
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setState("sending");
    setError("");
    try {
      const response = await fetch("/api/artist-listing/claim", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, message }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        window.location.href = `/login?next=${encodeURIComponent(`/artists/${slug}`)}`;
        return;
      }
      if (!response.ok) throw new Error(data.error ?? "Could not send your claim request.");
      setState(data.outcome === "claimed" ? "claimed" : "pending");
    } catch (claimError) {
      setError(claimError instanceof Error ? claimError.message : "Could not send your claim request.");
      setState("idle");
    }
  };

  if (state === "claimed") {
    return (
      <div className="rounded-ap border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900" role="status">
        <p className="flex items-center gap-2 font-semibold"><CheckCircle className="h-5 w-5" weight="fill" />This page is yours.</p>
        <p className="mt-1">Your email matched, so it was approved instantly.</p>
        <Link href="/app/workspace?tab=record#public-page" className="mt-3 inline-block font-semibold text-brand hover:underline">Edit your page →</Link>
      </div>
    );
  }
  if (state === "pending") {
    return (
      <div className="rounded-ap border border-brand/30 bg-brand/5 p-5 text-sm text-ink" role="status">
        <p className="font-semibold">Request sent.</p>
        <p className="mt-1 text-ink-soft">We&apos;ll review it and approve it once we&apos;ve verified you&apos;re {name}.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-ap border border-gold/40 bg-card p-5 shadow-ap">
      <h2 className="font-display text-lg font-bold text-ink">Is this you? Claim this page.</h2>
      <p className="mt-1 text-sm text-ink-soft">Claim it to edit your bio, photo and links, and get booking requests. It&apos;s free.</p>
      {signedIn ? (
        <>
          <label className="mt-4 block text-sm font-semibold text-ink" htmlFor="claim-message">How can we verify you&apos;re {name}?</label>
          <textarea
            id="claim-message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={3}
            maxLength={600}
            placeholder="Link to your official Instagram or Spotify, or the email on your booking page."
            className="mt-2 w-full resize-y rounded-ap border border-line bg-bg px-3 py-2.5 text-sm text-ink placeholder:text-ink-faint"
          />
          <p className="mt-1 text-xs text-ink-faint">Signed in with the email on this listing? It&apos;s approved instantly.</p>
        </>
      ) : null}
      {error ? <p className="mt-3 text-sm text-red-800" role="alert">{error}</p> : null}
      {signedIn ? (
        <button type="submit" disabled={state === "sending"} className="mt-4 inline-flex items-center gap-2 rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep disabled:opacity-60">
          {state === "sending" ? <SpinnerGap className="h-4 w-4 animate-spin" /> : null}
          {state === "sending" ? "Sending…" : "Claim this page"}
        </button>
      ) : (
        <Link href={`/login?next=${encodeURIComponent(`/artists/${slug}`)}`} className="mt-4 inline-block rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep">
          Sign in to claim
        </Link>
      )}
    </form>
  );
}
