"use client";

import { useState } from "react";
import { CONTACT_EMAIL } from "@/lib/contact";

/**
 * Roster review request form for /label-os (WS13, C5).
 * There is no demo booking backend in the codebase today, so this form
 * follows the existing label inquiry pattern used on /for-managers: it
 * composes the request into an email the visitor sends from their own
 * mail app to the Artispreneur contact inbox. Nothing is submitted to a
 * server and nothing is sent until the visitor presses send in their
 * own mail app.
 */
export function RosterReviewForm() {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [rosterSize, setRosterSize] = useState("5 to 10 artists");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const subject = encodeURIComponent(
      `Roster review request: ${company || "our label"}`,
    );
    const body = encodeURIComponent(
      [
        `Work email: ${email}`,
        `Company: ${company}`,
        `Roster size: ${rosterSize}`,
        "",
        "Please send information about the planned Label OS workspace, waitlist and roster review options.",
      ].join("\n"),
    );
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  }

  const inputClass =
    "h-11 w-full rounded-[10px] border border-line bg-elevated px-3 text-sm text-ink focus:border-brand focus:outline-none";
  const labelClass = "block text-sm font-semibold text-ink";

  return (
    <form
      onSubmit={submit}
      className="rounded-ap border border-line bg-card p-6 shadow-ap"
    >
      <h2 className="font-display text-xl font-bold text-ink">
        Ask about Label OS
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        Ask about the planned workspace and roster review options. The form opens
        your mail app with the request addressed to our team; nothing sends
        until you press send there.
      </p>
      <div className="mt-5 grid gap-4">
        <div>
          <label htmlFor="roster-email" className={labelClass}>
            Work email
          </label>
          <input data-clarity-mask="true"
            id="roster-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@yourlabel.com"
            className={`mt-1.5 ${inputClass}`}
          />
        </div>
        <div>
          <label htmlFor="roster-company" className={labelClass}>
            Company
          </label>
          <input data-clarity-mask="true"
            id="roster-company"
            type="text"
            required
            autoComplete="organization"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Label, management firm or publisher"
            className={`mt-1.5 ${inputClass}`}
          />
        </div>
        <div>
          <label htmlFor="roster-size" className={labelClass}>
            Roster size
          </label>
          <select
            id="roster-size"
            value={rosterSize}
            onChange={(e) => setRosterSize(e.target.value)}
            className={`mt-1.5 ${inputClass}`}
          >
            {[
              "5 to 10 artists",
              "11 to 25 artists",
              "26 to 50 artists",
              "More than 50 artists",
              "Fewer than 5 artists",
            ].map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>
      </div>
      <button
        type="submit"
        className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-xl bg-brand px-6 text-base font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
      >
        Ask about Label OS
      </button>
      <p className="mt-3 text-xs leading-relaxed text-ink-faint">
        $25 per artist seat per month, billed monthly. Label is on waitlist. Built for rosters of 5 to 50 artists.
      </p>
    </form>
  );
}
