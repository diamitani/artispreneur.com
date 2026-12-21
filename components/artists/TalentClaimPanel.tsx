"use client";

import { useState } from "react";
import Link from "next/link";

/**
 * Claim this listing for a Talent Index artist profile.
 * Signed-in claim with verification evidence; approval gate decides.
 * Correction path posts to the same endpoint. Nothing is sent or
 * published by submitting.
 */
export default function TalentClaimPanel({
  publicId,
  name,
  signedIn,
  claimed,
}: {
  publicId: string;
  name: string;
  signedIn: boolean;
  claimed: boolean;
}) {
  const [message, setMessage] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [correction, setCorrection] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "pending" | "claimed">("idle");
  const [error, setError] = useState("");

  if (claimed) {
    return (
      <section id="claim" className="mt-8 rounded-ap border border-line bg-parchment p-6">
        <h2 className="font-display text-2xl font-bold text-ink">Claimed profile</h2>
        <p className="mt-2 leading-relaxed text-ink-soft">
          This listing has been claimed by the artist. Signed-in members can
          request contact through Artispreneur. Private details are never published.
        </p>
      </section>
    );
  }

  const submit = async (kind: "claim" | "correction") => {
    setState("sending");
    setError("");
    try {
      const body =
        kind === "correction"
          ? { publicId, correction: { field: "summary", value: correction } }
          : {
              publicId,
              message: [message, evidenceUrl ? `Official link: ${evidenceUrl}` : ""].filter(Boolean).join("\n"),
              evidence: evidenceUrl ? ["social_profile"] : ["manual_review"],
            };
      const response = await fetch("/api/talent-index/claim", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        window.location.href = `/login?next=${encodeURIComponent(`/talent-index/${publicId}#claim`)}`;
        return;
      }
      if (!response.ok) throw new Error(data.error ?? "Could not send your request.");
      setState(data.decision === "claimed" ? "claimed" : "pending");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send your request.");
      setState("idle");
    }
  };

  return (
    <section id="claim" className="mt-8 rounded-ap border border-gold/40 bg-card p-6 shadow-ap">
      <h2 className="font-display text-2xl font-bold text-ink">Is this you? Claim this listing.</h2>
      <p className="mt-2 leading-relaxed text-ink-soft">
        Claim {name} to edit the bio, photo and links, set contact preferences,
        and turn this index profile into your artist page. Free. Claims are
        verified before anything changes: a matching signed-in email can claim
        instantly, otherwise the Artispreneur team reviews your evidence.
      </p>
      {state === "claimed" ? (
        <p className="mt-4 font-semibold text-ink" role="status">This listing is yours.</p>
      ) : state === "pending" ? (
        <p className="mt-4 font-semibold text-ink" role="status">
          Request sent. We will review it and approve once verified. Nothing has been published or sent.
        </p>
      ) : signedIn ? (
        <div className="mt-4 grid gap-3">
          <label className="text-sm font-semibold text-ink">
            Official link that proves this is you
            <input
              value={evidenceUrl}
              onChange={(e) => setEvidenceUrl(e.target.value)}
              placeholder="https://soundcloud.com/you or your official Instagram"
              className="mt-1 w-full rounded-md border border-line bg-bg px-3 py-2 font-normal text-ink"
            />
          </label>
          <label className="text-sm font-semibold text-ink">
            Anything else we should check?
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              maxLength={2000}
              className="mt-1 w-full rounded-md border border-line bg-bg px-3 py-2 font-normal text-ink"
            />
          </label>
          {error ? <p className="text-sm text-red-800" role="alert">{error}</p> : null}
          <button
            type="button"
            disabled={state === "sending"}
            onClick={() => submit("claim")}
            className="w-fit rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {state === "sending" ? "Sending..." : "Claim this listing"}
          </button>
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-ink">Not you, but something is wrong?</summary>
            <textarea
              value={correction}
              onChange={(e) => setCorrection(e.target.value)}
              rows={2}
              maxLength={1000}
              placeholder="Tell us what to correct. Corrections are reviewed before publishing."
              className="mt-2 w-full rounded-md border border-line bg-bg px-3 py-2 text-sm text-ink"
            />
            <button
              type="button"
              disabled={state === "sending" || !correction.trim()}
              onClick={() => submit("correction")}
              className="mt-2 rounded-ap border border-line px-4 py-2 text-sm font-semibold text-ink disabled:opacity-60"
            >
              Send correction
            </button>
          </details>
        </div>
      ) : (
        <Link
          href={`/login?next=${encodeURIComponent(`/talent-index/${publicId}#claim`)}`}
          className="mt-4 inline-block rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white"
        >
          Sign in to claim this listing
        </Link>
      )}
    </section>
  );
}
