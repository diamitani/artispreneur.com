"use client";

/**
 * Contract editor shell — structured placeholder, TipTap-ready.
 *
 * Deliberately NOT a rich-text editor yet: structured fields (title,
 * counterparty, type, status) + a plain textarea body. No
 * contenteditable, no fake toolbar. TipTap is PROPOSED (see build
 * notes) and NOT installed — when approved, the textarea is the seam
 * it replaces, and the field contract stays the same.
 *
 * Trust rules: edits apply only when you save (edit-before-apply),
 * Revert undoes unsaved edits, drafts live in this browser only, and
 * sharing/sending runs through an approval gate with sending disabled
 * (no backend). General information only, not legal advice.
 */

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, DownloadSimple } from "@phosphor-icons/react";
import {
  CONTRACT_STATUSES,
  CONTRACT_TYPES,
  contractTypeLabel,
  findContract,
  loadContractDrafts,
  newContractDraft,
  upsertContractDraft,
  type ContractRecord,
  type ContractStatus,
  type ContractType,
} from "@/lib/dashboard/contracts-adapter";
import { downloadTextFile, slugify } from "@/lib/dashboard/download";
import {
  DashboardEmptyState,
  dashboardButtonPrimaryClass,
  dashboardButtonSecondaryClass,
  dashboardInputClass,
} from "@/components/dashboard/DashboardBits";
import { ApprovalGate } from "@/components/dashboard/TrustPatterns";
import { cn } from "@/lib/utils";

const VALID_TYPES: ContractType[] = [
  "split-sheet",
  "collab-agreement",
  "license-brief",
  "booking-agreement",
  "other",
];

interface EditorPrefill {
  title?: string;
  counterparty?: string;
  type?: string;
}

interface FormState {
  title: string;
  counterparty: string;
  type: ContractType;
  status: ContractStatus;
  body: string;
}

function toForm(record: ContractRecord): FormState {
  return {
    title: record.title,
    counterparty: record.counterparty,
    type: record.type,
    status: record.status,
    body: record.body,
  };
}

function isDirty(a: FormState, b: FormState): boolean {
  return (
    a.title !== b.title ||
    a.counterparty !== b.counterparty ||
    a.type !== b.type ||
    a.status !== b.status ||
    a.body !== b.body
  );
}

export default function ContractEditor({
  contractId,
  prefill,
}: {
  contractId: string;
  prefill?: EditorPrefill;
}) {
  const [ready, setReady] = useState(false);
  const [base, setBase] = useState<ContractRecord | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [form, setForm] = useState<FormState>({
    title: "",
    counterparty: "",
    type: "split-sheet",
    status: "draft",
    body: "",
  });
  const [savedSnapshot, setSavedSnapshot] = useState<FormState | null>(null);
  const [savedDraftId, setSavedDraftId] = useState<string | null>(null);
  const [savedFlash, setSavedFlash] = useState("");
  // Prefill that arrived while the form held unsaved edits: held back
  // (never clobbering) until the artist chooses. Keyed to the load
  // target it arrived with, so a stale prefill can never apply to a
  // different target after back/forward navigation. See the load effect.
  const [pendingPrefill, setPendingPrefill] = useState<{
    loadKey: string;
    prefill: EditorPrefill;
  } | null>(null);

  // Stable key for the current load target: an existing contract id, or
  // the /new prefill values. The effect re-runs only when the target
  // changes, so in-page navigation to a new prefill is honored (F4)
  // while ordinary typing never reloads the form.
  const prefillKey = `${prefill?.title ?? ""}\n${prefill?.counterparty ?? ""}\n${prefill?.type ?? ""}`;
  const loadKey = contractId === "new" ? `new:${prefillKey}` : `id:${contractId}`;
  const appliedLoadKey = useRef<string | null>(null);

  const applyPrefill = (next: EditorPrefill | undefined) => {
    const draft = newContractDraft();
    const prefilled: ContractRecord = {
      ...draft,
      title: next?.title ?? "",
      counterparty: next?.counterparty ?? "",
      type:
        next?.type && VALID_TYPES.includes(next.type as ContractType)
          ? (next.type as ContractType)
          : "split-sheet",
    };
    setBase(prefilled);
    setForm(toForm(prefilled));
    setSavedSnapshot(toForm(prefilled));
    setSavedDraftId(null);
    setSavedFlash("");
    setNotFound(false);
  };

  useEffect(() => {
    if (appliedLoadKey.current === loadKey) {
      // Returning to an already-seen target: a pending prefill keyed
      // to a different target is stale — drop it so "Use the new
      // details" can never apply the wrong details (R1).
      if (pendingPrefill && pendingPrefill.loadKey !== loadKey) {
        setPendingPrefill(null);
      }
      return;
    }
    if (contractId === "new") {
      // A still-unanswered banner means the previous target was never
      // resolved: treat the form as dirty regardless of the snapshot
      // comparison, so a second navigation cannot re-enter the
      // untouched branch and discard the edits the banner promised
      // were kept (R1).
      const untouched =
        pendingPrefill === null &&
        (!savedSnapshot || !isDirty(form, savedSnapshot));
      if (untouched) {
        // Safe to prefill: the form holds no unsaved edits.
        applyPrefill(prefill);
        appliedLoadKey.current = loadKey;
        setPendingPrefill(null);
      } else {
        // Dirty form: NEVER clobber user edits. Keep the edits, reset
        // the draft identity (a /new URL must never save over the
        // draft the edits came from), and hold the prefill — keyed to
        // this target — for an explicit choice in the banner below.
        // This target is recorded as seen (applied-or-deferred), and
        // the pre-navigation snapshot is KEPT as the dirtiness
        // baseline: resetting it to the form would erase the evidence
        // that edits exist and let a later navigation silently
        // discard them (R1).
        const draft = newContractDraft();
        setBase({ ...draft, ...form });
        setSavedDraftId(null);
        appliedLoadKey.current = loadKey;
        setPendingPrefill({ loadKey, prefill: prefill ?? {} });
      }
    } else {
      const found = findContract(contractId, loadContractDrafts());
      if (!found) {
        setNotFound(true);
        setBase(null);
      } else {
        setNotFound(false);
        setBase(found);
        setForm(toForm(found));
        setSavedSnapshot(toForm(found));
        setSavedDraftId(found.source === "browser-draft" ? found.id : null);
      }
      appliedLoadKey.current = loadKey;
      setPendingPrefill(null);
    }
    setReady(true);
    // Runs only when the load target changes; form/savedSnapshot/
    // pendingPrefill are read from the render that carried the new
    // target, which is the current user state at navigation time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadKey]);

  const usePendingPrefill = () => {
    // Only ever apply a prefill keyed to the current target. A stale
    // pending prefill is dropped, never applied (R1).
    if (pendingPrefill && pendingPrefill.loadKey === loadKey) {
      applyPrefill(pendingPrefill.prefill);
      appliedLoadKey.current = loadKey;
    }
    setPendingPrefill(null);
  };

  const keepEdits = () => {
    appliedLoadKey.current = loadKey;
    setPendingPrefill(null);
  };

  const dirty = useMemo(
    () => (savedSnapshot ? isDirty(form, savedSnapshot) : false),
    [form, savedSnapshot],
  );

  const handleSave = () => {
    // Samples stay untouched: saving a sample's edits mints a NEW
    // browser draft, so the sample and the draft never share an id.
    const id = savedDraftId ?? newContractDraft().id;
    const saved = upsertContractDraft({
      id,
      title: form.title,
      counterparty: form.counterparty,
      type: form.type,
      status: form.status,
      body: form.body,
      updatedAt: new Date().toISOString(),
      source: "browser-draft",
    });
    setSavedDraftId(saved.id);
    setSavedSnapshot(toForm(saved));
    setSavedFlash("Saved in this browser.");
    window.setTimeout(() => setSavedFlash(""), 4000);
  };

  const handleRevert = () => {
    if (savedSnapshot) setForm(savedSnapshot);
  };

  const handleDownload = () => {
    const lines = [
      `# ${form.title || "Untitled contract"}`,
      "",
      `Type: ${contractTypeLabel(form.type)}`,
      `Counterparty: ${form.counterparty || "—"}`,
      `Status: ${form.status} (label in this browser only)`,
      "",
      form.body,
      "",
      "General information only, not legal advice.",
      "",
    ];
    downloadTextFile(
      `${slugify(form.title || "contract")}.md`,
      lines.join("\n"),
      "text/markdown;charset=utf-8",
    );
  };

  const seed = `Review this ${contractTypeLabel(form.type).toLowerCase()} draft in plain English: "${form.title || "untitled"}" with ${form.counterparty || "a collaborator"}. Flag anything unfair or unclear, and explain each term simply. General information only — I will have a lawyer review it before signing.`;

  if (!ready) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6" aria-label="Loading">
        <div className="h-8 w-64 animate-pulse rounded-ap bg-muted" />
        <div className="mt-6 h-96 animate-pulse rounded-ap border border-line bg-elevated" />
      </div>
    );
  }

  if (notFound || !base) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <DashboardEmptyState
          title="Contract not found"
          body="It may have been deleted, or it lives in a different browser — drafts are saved in this browser only."
          action={
            <Link
              href="/app/contracts"
              className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
            >
              Back to contracts
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link
        href="/app/contracts"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft transition hover:text-brand"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Back to contracts
      </Link>

      <header className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            {form.title || "Untitled contract"}
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            {base.source === "sample"
              ? "Sample structure — saving creates your own draft in this browser. The sample stays unchanged."
              : "Draft saved in this browser only. Nothing here is sent or signed."}
            {dirty ? " Unsaved changes." : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleRevert}
            disabled={!dirty}
            className={dashboardButtonSecondaryClass}
          >
            Revert changes
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className={cn(
              dashboardButtonSecondaryClass,
              "inline-flex items-center gap-2",
            )}
          >
            <DownloadSimple className="h-4 w-4" aria-hidden />
            Download .md
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!form.title.trim() && !form.body.trim()}
            className={dashboardButtonPrimaryClass}
          >
            Save draft
          </button>
        </div>
      </header>
      {savedFlash && (
        <p role="status" className="mt-2 text-sm font-medium text-[var(--ap-success)]">
          {savedFlash}
        </p>
      )}
      {pendingPrefill && pendingPrefill.loadKey === loadKey && (
        <div
          role="status"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-ap border border-line bg-muted px-4 py-3 text-sm"
        >
          <p className="text-ink">
            This link asked for different contract details, but you have
            unsaved edits — your edits were kept.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={usePendingPrefill}
              className={dashboardButtonSecondaryClass}
            >
              Use the new details
            </button>
            <button
              type="button"
              onClick={keepEdits}
              className="rounded-ap px-3 py-2 text-sm font-medium text-brand transition hover:bg-brand/10"
            >
              Keep my edits
            </button>
          </div>
        </div>
      )}

      {/* TODO: TipTap is PROPOSED, not installed (see build notes). This
          textarea is the placeholder the editor replaces; keep the field
          contract (title/counterparty/type/status/body) unchanged. */}
      <div className="mt-6 rounded-ap border border-gold/60 bg-gold-soft px-4 py-3 text-sm text-ink">
        <span className="font-semibold">Plain-text editor.</span> Rich-text
        editing (TipTap, proposed — not installed) will replace the text
        area below. Structure and drafts work today.
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-ink">
              Title
            </span>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Split Sheet — Midnight Run"
              className={cn(dashboardInputClass, "w-full")}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-ink">
              Counterparty
            </span>
            <input
              value={form.counterparty}
              onChange={(e) =>
                setForm({ ...form, counterparty: e.target.value })
              }
              placeholder="Who is the other side?"
              className={cn(dashboardInputClass, "w-full")}
            />
            <span className="mt-1 block text-xs text-ink-soft">
              The artist, label, venue, or buyer on the other side.
            </span>
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                Type
              </span>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value as ContractType })
                }
                className={cn(dashboardInputClass, "w-full")}
              >
                {CONTRACT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">
                Status
              </span>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as ContractStatus })
                }
                className={cn(dashboardInputClass, "w-full")}
              >
                {CONTRACT_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <span className="mt-1 block text-xs text-ink-soft">
                A label in this browser only.
              </span>
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-ink">
              Contract text
            </span>
            <textarea
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              rows={16}
              placeholder="Names, splits, terms, dates — in plain language first. The agent can help you word it."
              className={cn(
                dashboardInputClass,
                "w-full resize-y leading-relaxed",
              )}
            />
            <span className="mt-1 block text-xs text-ink-soft">
              Edits stay here until you save. Revert brings back the last
              saved version.
            </span>
          </label>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <ApprovalGate
            title="Share or send"
            reviewLines={[
              `Contract: ${form.title || "Untitled"} (${contractTypeLabel(form.type)})`,
              `Counterparty: ${form.counterparty || "Not named yet"}`,
              "You review the full text above before approving.",
            ]}
            sendLabel="Send for signature"
            todo="Sending and e-signature are not wired — this draft stays in your browser until a send path exists with your approval at every step. Download the .md to share it yourself."
          />

          <section className="rounded-ap border border-line bg-elevated p-5 text-sm">
            <h2 className="font-display text-base font-bold text-ink">
              Keep going
            </h2>
            <ul className="mt-3 space-y-3">
              <li>
                <Link
                  href={`/app?seed=${encodeURIComponent(seed)}`}
                  className="font-medium text-brand hover:underline"
                >
                  Review this draft in chat
                </Link>
                <span className="block text-ink-soft">
                  Plain-English review. Paste the text into chat — the agent
                  cannot see this draft on its own.
                </span>
              </li>
              <li>
                <Link
                  href="/app/files"
                  className="font-medium text-brand hover:underline"
                >
                  File the signed copy
                </Link>
                <span className="block text-ink-soft">
                  TODO: saving a contract into Files needs the file backend
                  — Files opens separately for now.
                </span>
              </li>
            </ul>
          </section>

          <p className="text-sm text-ink-soft">
            General information only, not legal advice. Have a lawyer review
            anything before you sign it.
          </p>
        </div>
      </div>
    </div>
  );
}
