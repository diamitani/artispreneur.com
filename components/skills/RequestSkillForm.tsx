"use client";

import { useMemo, useState } from "react";
import { CONTACT_EMAIL } from "@/lib/contact";

/**
 * WL-6 — Request a skill (soft marketplace).
 * No third-party sellers, uploads, payouts, or reviews.
 */
export default function RequestSkillForm({
  defaultSkillName = "",
  defaultSkillSlug = "",
  compact = false,
}: {
  defaultSkillName?: string;
  defaultSkillSlug?: string;
  compact?: boolean;
}) {
  const [skillName, setSkillName] = useState(defaultSkillName);
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "err">("idle");
  const [message, setMessage] = useState("");
  const [mailto, setMailto] = useState("");

  const subjectPreview = useMemo(
    () => (skillName.trim() ? `Request: ${skillName.trim()}` : "Request a skill"),
    [skillName],
  );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setMessage("");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "skill_request",
          skillName: skillName.trim(),
          skillSlug: defaultSkillSlug || undefined,
          email: email.trim() || undefined,
          note: note.trim() || undefined,
          source: "services-request-form",
        }),
      });
      const data = (await res.json()) as {
        message?: string;
        mailto?: string;
        error?: string;
      };
      if (!res.ok) {
        setStatus("err");
        setMessage(data.error ?? "Could not send request.");
        return;
      }
      setStatus("ok");
      setMessage(data.message ?? "Request received.");
      setMailto(data.mailto ?? `mailto:${CONTACT_EMAIL}`);
      setNote("");
    } catch {
      setStatus("err");
      setMessage("Network error — try email instead.");
      setMailto(
        `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subjectPreview)}&body=${encodeURIComponent(note || skillName)}`,
      );
    }
  }

  return (
    <form
      id="request-skill"
      onSubmit={onSubmit}
      className={
        compact
          ? "rounded-2xl border border-line bg-card p-5 shadow-sm"
          : "rounded-2xl border border-dashed border-line bg-muted/40 p-6 sm:p-8"
      }
      aria-label="Request a skill"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint">Soft marketplace</p>
      <h2 className="mt-2 font-display text-xl font-bold text-ink sm:text-2xl">Request a skill</h2>
      <p className="mt-1 max-w-xl text-sm leading-relaxed text-ink-soft">
        First-party only for weekend launch — no seller marketplace, uploads, payouts, or reviews.
        Tell us what you need; we prioritize Lab drops and flagship expansions.
      </p>

      <div className={`mt-5 grid gap-3 ${compact ? "" : "sm:grid-cols-2"}`}>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-ink">Skill you want</span>
          <input
            required
            value={skillName}
            onChange={(e) => setSkillName(e.target.value)}
            placeholder="e.g. Festival application pack"
            className="w-full rounded-ap border border-line bg-card px-3 py-2.5 text-ink outline-none focus:border-brand"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-ink">
            Email <span className="font-normal text-ink-faint">(optional)</span>
          </span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@artist.com"
            className="w-full rounded-ap border border-line bg-card px-3 py-2.5 text-ink outline-none focus:border-brand"
          />
        </label>
      </div>
      <label className="mt-3 block text-sm">
        <span className="mb-1 block font-medium text-ink">
          Why it matters <span className="font-normal text-ink-faint">(optional)</span>
        </span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={compact ? 2 : 3}
          placeholder="What job are you trying to finish?"
          className="w-full rounded-ap border border-line bg-card px-3 py-2.5 text-ink outline-none focus:border-brand"
        />
      </label>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={status === "loading"}
          className="rounded-ap bg-ink px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand disabled:opacity-60"
        >
          {status === "loading" ? "Sending…" : "Submit request"}
        </button>
        <a
          href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subjectPreview)}`}
          className="text-sm font-semibold text-brand hover:underline"
        >
          Or email {CONTACT_EMAIL}
        </a>
      </div>

      {message && (
        <p
          className={`mt-3 text-sm ${status === "err" ? "text-brand" : "text-emerald-800"}`}
          role="status"
        >
          {message}{" "}
          {mailto && status !== "loading" && (
            <a href={mailto} className="font-semibold underline">
              Open email draft
            </a>
          )}
        </p>
      )}
    </form>
  );
}
