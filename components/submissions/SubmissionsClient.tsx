"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SpinnerGap, Trash, WarningCircle } from "@phosphor-icons/react";
import {
  KIND_LABELS,
  STATUS_LABELS,
  SUBMISSION_KINDS,
  SUBMISSION_STATUSES,
  daysUntil,
  formatFee,
  upcomingDeadlines,
  type ArtistSubmission,
  type SubmissionKind,
  type SubmissionStatus,
} from "@/lib/submissions";

const fieldClass =
  "w-full rounded-ap border border-line bg-card px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none";

function deadlineLabel(s: ArtistSubmission): string | null {
  const d = daysUntil(s.deadline);
  if (d === null) return null;
  if (d < 0) return `Deadline passed (${s.deadline})`;
  if (d === 0) return "Due today";
  if (d === 1) return "Due tomorrow";
  return `Due in ${d} days (${s.deadline})`;
}

/**
 * Submissions tracker: every festival, showcase, contest, playlist, grant
 * and sync brief the artist is going for, with deadlines and fees.
 */
export default function SubmissionsClient() {
  const [items, setItems] = useState<ArtistSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<SubmissionKind>("festival");
  const [url, setUrl] = useState("");
  const [deadline, setDeadline] = useState("");
  const [fee, setFee] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/submissions");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Could not load your submissions.");
        if (!cancelled) setItems(data.submissions ?? []);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load your submissions.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, kind, url, deadline, fee: fee === "" ? null : fee, notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save the submission.");
      setItems((prev) => [data.submission, ...prev]);
      setTitle("");
      setUrl("");
      setDeadline("");
      setFee("");
      setNotes("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the submission.");
    } finally {
      setSaving(false);
    }
  }

  async function update(id: string, changes: Record<string, unknown>) {
    setError("");
    try {
      const res = await fetch(`/api/submissions?id=${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not update the submission.");
      setItems((prev) => prev.map((s) => (s.id === id ? data.submission : s)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update the submission.");
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Remove this from your submissions?")) return;
    setError("");
    try {
      const res = await fetch(`/api/submissions?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not delete the submission.");
      setItems((prev) => prev.filter((s) => s.id !== id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete the submission.");
    }
  }

  const soon = upcomingDeadlines(items);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-ap border border-line bg-muted/40 p-3 text-sm text-ink">
          <WarningCircle size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden />
          {error}
        </p>
      )}

      <form onSubmit={add} className="space-y-3 rounded-ap border border-line bg-card p-5 shadow-ap">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-ink">Add something to apply for</h2>
          <Link href="/app/desks/go?kind=outreach" className="text-sm font-semibold text-brand hover:underline">
            Ask the Outreach Manager to find opportunities
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium text-ink">
            What is it?
            <input className={fieldClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} required placeholder="e.g. SXSW 2027 showcase" />
          </label>
          <label className="text-sm font-medium text-ink">
            Type
            <select className={fieldClass} value={kind} onChange={(e) => setKind(e.target.value as SubmissionKind)}>
              {SUBMISSION_KINDS.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-ink">
            Where to apply (link)
            <input className={fieldClass} value={url} onChange={(e) => setUrl(e.target.value)} maxLength={500} />
          </label>
          <label className="text-sm font-medium text-ink">
            Deadline
            <input className={fieldClass} type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </label>
          <label className="text-sm font-medium text-ink">
            Entry fee in dollars (0 if free)
            <input className={fieldClass} inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} maxLength={10} />
          </label>
          <label className="text-sm font-medium text-ink">
            Notes
            <input className={fieldClass} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} />
          </label>
        </div>
        <button
          type="submit"
          disabled={saving || !title.trim()}
          className="inline-flex items-center gap-2 rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep disabled:opacity-50"
        >
          {saving && <SpinnerGap size={16} className="animate-spin" aria-hidden />}
          Save
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-ink-soft">Loading your submissions…</p>
      ) : items.length === 0 ? (
        <div className="rounded-ap border border-dashed border-line bg-muted/40 p-10 text-center">
          <p className="font-display text-lg font-bold text-ink">Nothing tracked yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-soft">
            Keep every festival, contest, playlist, grant and sync brief you&apos;re going for in one place, with
            deadlines and fees, so nothing slips.
          </p>
        </div>
      ) : (
        <>
          {soon.length > 0 && (
            <p className="rounded-ap border border-brand/40 bg-brand/5 p-3 text-sm font-medium text-ink">
              Coming up in the next 2 weeks: {soon.map((s) => `${s.title} (${s.deadline})`).join(", ")}
            </p>
          )}
          <ul className="space-y-3">
            {items.map((s) => (
              <li key={s.id} className="rounded-ap border border-line bg-card p-4 shadow-ap">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-base font-bold text-ink">{s.title}</p>
                    <p className="text-xs text-ink-soft">
                      {KIND_LABELS[s.kind]} · {formatFee(s.fee)}
                      {deadlineLabel(s) && <> · {deadlineLabel(s)}</>}
                      {s.url && /^https?:\/\//i.test(s.url) && (
                        <> · <a className="hover:underline" href={s.url} target="_blank" rel="noopener noreferrer">apply here</a></>
                      )}
                    </p>
                    {s.notes && <p className="mt-1 text-sm text-ink-soft">{s.notes}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="sr-only" htmlFor={`status-${s.id}`}>Status for {s.title}</label>
                    <select
                      id={`status-${s.id}`}
                      className={`${fieldClass} w-auto`}
                      value={s.status}
                      onChange={(e) => update(s.id, { status: e.target.value as SubmissionStatus })}
                    >
                      {SUBMISSION_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                    <label className="sr-only" htmlFor={`deadline-${s.id}`}>Deadline for {s.title}</label>
                    <input
                      id={`deadline-${s.id}`}
                      type="date"
                      className={`${fieldClass} w-auto`}
                      value={s.deadline ?? ""}
                      onChange={(e) => update(s.id, { deadline: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() => remove(s.id)}
                      aria-label={`Delete ${s.title}`}
                      className="rounded-ap border border-line p-2 text-ink-soft transition hover:text-ink"
                    >
                      <Trash size={16} aria-hidden />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
