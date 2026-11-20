"use client";

/**
 * Skeptic-proof trust patterns (tier-1 bar, 2026-11-18).
 *
 * No hype, no black box: every AI-adjacent surface shows what it used,
 * keeps the artist in charge of anything external, and never auto-sends,
 * auto-publishes, or auto-signs. These are PATTERNS — where the backend
 * is not wired, the pattern says so (TODO) instead of pretending.
 *
 * Deliberately avoided: invented citations, fake approval records,
 * "AI confidence" scores, streaks/gamification, and any Send button
 * that fires without an explicit approval step.
 */

import { useState } from "react";
import { CheckCircle, Eye } from "@phosphor-icons/react";

/**
 * "Show your work": what data fed this view or suggestion. Lines must
 * name real sources (an API, a table, the browser store, the artist's
 * own input). When a source is not wired yet, say so in `todo`.
 */
export function ShowYourWorkNote({
  lines,
  todo,
}: {
  lines: string[];
  todo?: string;
}) {
  return (
    <section
      aria-label="What this used"
      className="rounded-ap border border-line bg-muted px-4 py-3 text-sm"
    >
      <h2 className="flex items-center gap-2 font-semibold text-ink">
        <Eye className="h-4 w-4 text-ink-soft" aria-hidden />
        What this used
      </h2>
      <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-ink-soft">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {todo ? (
        <p className="mt-2 text-ink-soft">
          <span className="font-semibold text-ink">Not wired yet:</span> {todo}
        </p>
      ) : null}
    </section>
  );
}

/**
 * Review → Approve → Send, approval-gated. Nothing external happens in
 * the review step. Send stays disabled with an honest TODO until a
 * real send path exists — approving only records intent in this view,
 * and approval can be undone. The artist decides; the UI never sends
 * on its own.
 */
export function ApprovalGate({
  title,
  reviewLines,
  approveLabel = "Approve",
  sendLabel = "Send",
  todo,
}: {
  title: string;
  reviewLines: string[];
  approveLabel?: string;
  sendLabel?: string;
  /** Why the final step cannot fire yet. Shown verbatim, always. */
  todo: string;
}) {
  const [approved, setApproved] = useState(false);
  // Who/when, recorded in-session (F13): approval is attributable
  // while this view is open. It is NOT persisted and NOT a send —
  // sending stays disabled with no handler, as before.
  const [approvedAt, setApprovedAt] = useState<string | null>(null);

  const handleApprove = () => {
    setApproved(true);
    setApprovedAt(new Date().toLocaleString());
  };

  const handleUndoApproval = () => {
    setApproved(false);
    setApprovedAt(null);
  };

  return (
    <section
      aria-label={title}
      className="rounded-ap border border-line bg-elevated px-4 py-4 text-sm"
    >
      <h2 className="font-display text-base font-bold text-ink">{title}</h2>
      <ol className="mt-3 space-y-2">
        <li className="flex gap-2">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-[11px] font-bold text-white">
            1
          </span>
          <div>
            <p className="font-semibold text-ink">Review</p>
            <ul className="mt-0.5 list-disc space-y-0.5 pl-5 text-ink-soft">
              {reviewLines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </li>
        <li className="flex gap-2">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-[11px] font-bold text-white">
            2
          </span>
          <div>
            <p className="font-semibold text-ink">Approve</p>
            <p className="text-ink-soft">
              You decide. Nothing leaves here without your say-so, and you
              can undo approval below.
            </p>
          </div>
        </li>
        <li className="flex gap-2">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-bold text-ink-soft">
            3
          </span>
          <div>
            <p className="font-semibold text-ink">{sendLabel}</p>
            <p className="text-ink-soft">{todo}</p>
          </div>
        </li>
      </ol>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        {approved ? (
          <>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ap-success)]">
              <CheckCircle className="h-4 w-4" weight="fill" aria-hidden />
              Approved by you{approvedAt ? ` · ${approvedAt}` : ""}
            </span>
            <button
              type="button"
              disabled
              title={todo}
              className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
            >
              {sendLabel}
            </button>
            <button
              type="button"
              onClick={handleUndoApproval}
              className="rounded-ap border border-line px-4 py-2 text-sm font-medium text-ink transition hover:bg-muted"
            >
              Undo approval
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={handleApprove}
            className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
          >
            {approveLabel}
          </button>
        )}
      </div>
      {approved && (
        <p className="mt-2 text-xs text-ink-faint">
          Recorded in this view only — approval is not saved, and nothing
          is sent from here.
        </p>
      )}
    </section>
  );
}
