"use client";

import { useState } from "react";
import { HUMAN_SERVICE_TYPES } from "@/lib/human-services";
import { CONTACT_EMAIL } from "@/lib/contact";

/**
 * WL-7 — Human help waitlist stub (not a two-sided marketplace).
 */
export default function HumanServicesStub() {
  const [serviceId, setServiceId] = useState(HUMAN_SERVICE_TYPES[0]?.id ?? "");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "err">("idle");
  const [message, setMessage] = useState("");

  async function joinWaitlist(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setMessage("");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "human_service",
          serviceId,
          email: email.trim() || undefined,
          source: "directory-human-stub",
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string; mailto?: string };
      if (!res.ok) {
        setStatus("err");
        setMessage(data.error ?? "Could not join waitlist.");
        return;
      }
      setStatus("ok");
      setMessage(data.message ?? "You're on the list.");
    } catch {
      setStatus("err");
      setMessage(`Network error — email ${CONTACT_EMAIL}`);
    }
  }

  return (
    <section
      id="human-help"
      className="mt-14 overflow-hidden rounded-ap border border-line bg-card shadow-ap"
      aria-label="Human help waitlist"
    >
      <div className="border-b border-line bg-ink px-6 py-6 text-white sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-ink">Human help</p>
        <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
          Bookable help types — waitlist for soft launch
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/70">
          Not a two-sided marketplace. Join the list for short, first-party human assists that pair
          with your Workspace desks. No seller onboarding, payouts, or reviews this weekend.
        </p>
      </div>

      <div className="grid gap-8 px-6 py-8 sm:px-8 lg:grid-cols-[1.2fr_1fr]">
        <ul className="grid gap-3 sm:grid-cols-2">
          {HUMAN_SERVICE_TYPES.map((s) => (
            <li
              key={s.id}
              className={`rounded-xl border p-4 transition ${
                serviceId === s.id ? "border-brand bg-brand/5 shadow-sm" : "border-line bg-bg"
              }`}
            >
              <button
                type="button"
                onClick={() => setServiceId(s.id)}
                className="w-full text-left"
                aria-pressed={serviceId === s.id}
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
                  {s.desk} agent
                </span>
                <span className="mt-1 block font-display text-base font-bold text-ink">{s.name}</span>
                <span className="mt-1 block text-sm leading-relaxed text-ink-soft">{s.blurb}</span>
              </button>
            </li>
          ))}
        </ul>

        <form onSubmit={joinWaitlist} className="rounded-xl border border-line bg-muted/40 p-5">
          <p className="text-sm font-semibold text-ink">Join the waitlist</p>
          <p className="mt-1 text-xs text-ink-faint">
            We&apos;ll email when a slot opens. Agents + Directory stay self-serve in Workspace.
          </p>
          <label className="mt-4 block text-sm">
            <span className="mb-1 block font-medium text-ink">Selected help</span>
            <select
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
              className="w-full rounded-ap border border-line bg-card px-3 py-2.5 text-ink outline-none focus:border-brand"
            >
              {HUMAN_SERVICE_TYPES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-3 block text-sm">
            <span className="mb-1 block font-medium text-ink">
              Email <span className="font-normal text-ink-faint">(optional if signed in)</span>
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@artist.com"
              className="w-full rounded-ap border border-line bg-card px-3 py-2.5 text-ink outline-none focus:border-brand"
            />
          </label>
          <button
            type="submit"
            disabled={status === "loading"}
            className="mt-4 w-full rounded-ap bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep disabled:opacity-60"
          >
            {status === "loading" ? "Joining…" : "Join waitlist"}
          </button>
          {message && (
            <p
              className={`mt-3 text-sm ${status === "err" ? "text-brand" : "text-emerald-800"}`}
              role="status"
            >
              {message}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
