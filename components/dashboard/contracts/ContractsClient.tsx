"use client";

/**
 * Contracts list — split sheets, sync licenses, booking agreements.
 *
 * Records are SAMPLE shapes plus drafts saved in THIS BROWSER
 * (lib/dashboard/contracts-adapter.ts). No contracts backend exists:
 * status is a local label, nothing here is sent or signed, and deleting
 * a draft can be undone in this session.
 */

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FileText, Plus, Trash } from "@phosphor-icons/react";
import {
  CONTRACT_STATUSES,
  CONTRACT_TYPES,
  allContracts,
  contractStatusLabel,
  contractTypeLabel,
  deleteContractDraft,
  loadContractDrafts,
  upsertContractDraft,
  type ContractRecord,
  type ContractStatus,
  type ContractType,
} from "@/lib/dashboard/contracts-adapter";
import {
  DashboardEmptyState,
  DashboardGridSkeleton,
  DashboardPageHeader,
  SampleBadge,
  StatusPill,
  dashboardInputClass,
} from "@/components/dashboard/DashboardBits";
import { ShowYourWorkNote } from "@/components/dashboard/TrustPatterns";

function statusTone(status: ContractStatus): "brand" | "muted" | "gold" | "green" {
  switch (status) {
    case "signed":
      return "green";
    case "sent":
      return "brand";
    case "in-review":
      return "gold";
    default:
      return "muted";
  }
}

export default function ContractsClient() {
  const [drafts, setDrafts] = useState<ContractRecord[] | null>(null);
  const [status, setStatus] = useState<ContractStatus | "all">("all");
  const [type, setType] = useState<ContractType | "all">("all");
  const [query, setQuery] = useState("");
  // Undo stack (most recent last, capped): a second delete no longer
  // orphans the first. In-memory / session-only, as before.
  const [deletedStack, setDeletedStack] = useState<ContractRecord[]>([]);

  useEffect(() => {
    setDrafts(loadContractDrafts());
  }, []);

  const contracts = useMemo(
    () => (drafts === null ? [] : allContracts(drafts)),
    [drafts],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return contracts.filter((c) => {
      if (status !== "all" && c.status !== status) return false;
      if (type !== "all" && c.type !== type) return false;
      if (
        q &&
        !`${c.title} ${c.counterparty}`.toLowerCase().includes(q)
      )
        return false;
      return true;
    });
  }, [contracts, status, type, query]);

  const handleDelete = (record: ContractRecord) => {
    if (!window.confirm("Delete this draft? It only exists in this browser.")) {
      return;
    }
    deleteContractDraft(record.id);
    setDrafts(loadContractDrafts());
    setDeletedStack((prev) => [...prev, record].slice(-5));
  };

  const handleUndoDelete = () => {
    const lastDeleted = deletedStack[deletedStack.length - 1];
    if (!lastDeleted) return;
    upsertContractDraft(lastDeleted);
    setDrafts(loadContractDrafts());
    setDeletedStack((prev) => prev.slice(0, -1));
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <DashboardPageHeader
        title="Contracts"
        description="Split sheets, sync licenses, and booking agreements — drafted in plain language, reviewed by you, never signed by the software."
        actions={
          <Link
            href="/app/contracts/new"
            className="inline-flex items-center gap-2 rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
          >
            <Plus className="h-4 w-4" aria-hidden />
            New contract
          </Link>
        }
      />

      <ShowYourWorkNote
        lines={[
          "Sample records are fixed shapes from lib/dashboard/contracts-adapter.ts, labelled Sample.",
          "Your drafts are saved in this browser only (localStorage) — not shared, not backed up, not legal records.",
        ]}
        todo="A contracts table + authenticated API + storage for signed PDFs. Sending and e-signature stay disabled until then."
      />

      {deletedStack.length > 0 && (
        <div
          role="status"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-ap border border-line bg-elevated px-4 py-3 text-sm"
        >
          <p className="text-ink">
            Deleted draft “
            {deletedStack[deletedStack.length - 1].title ||
              "Untitled contract"}
            ”.
            {deletedStack.length > 1
              ? ` ${deletedStack.length} deletions can be undone, most recent first.`
              : ""}
          </p>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="font-semibold text-brand hover:underline"
          >
            Undo
          </button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className="relative flex-1 basis-56">
          <span className="sr-only">Search contracts</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles and counterparties…"
            className={dashboardInputClass + " w-full"}
          />
        </label>
        <select
          aria-label="Type"
          value={type}
          onChange={(e) => setType(e.target.value as ContractType | "all")}
          className={dashboardInputClass}
        >
          <option value="all">All types</option>
          {CONTRACT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as ContractStatus | "all")}
          className={dashboardInputClass}
        >
          <option value="all">All statuses</option>
          {CONTRACT_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {drafts === null ? (
        <div className="mt-4">
          <DashboardGridSkeleton />
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-4">
          <DashboardEmptyState
            title="No contracts here"
            body="A split sheet or booking agreement takes minutes to draft and saves the awkward conversation later — start with the names and the split."
            action={
              <Link
                href="/app/contracts/new"
                className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
              >
                New contract
              </Link>
            }
          />
        </div>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((c) => (
            <li
              key={c.id}
              className="group relative flex flex-col rounded-ap border border-line bg-elevated p-5 transition hover:border-brand/40"
            >
              <Link href={`/app/contracts/${c.id}`} className="flex flex-1 flex-col">
                <span className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ap bg-brand/10 text-brand">
                    <FileText className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-display text-base font-bold text-ink">
                      {c.title || "Untitled contract"}
                    </span>
                    <span className="block truncate text-xs text-ink-soft">
                      {contractTypeLabel(c.type)}
                      {c.counterparty ? ` · ${c.counterparty}` : ""}
                    </span>
                  </span>
                </span>
                <span className="mt-4 flex flex-wrap items-center gap-2">
                  <StatusPill tone={statusTone(c.status)}>
                    {contractStatusLabel(c.status)}
                  </StatusPill>
                  {c.source === "sample" ? (
                    <SampleBadge />
                  ) : (
                    <span className="inline-block rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-ink-soft">
                      Draft in this browser
                    </span>
                  )}
                </span>
                <span className="mt-3 text-xs text-ink-faint">
                  Updated {new Date(c.updatedAt).toLocaleDateString()}
                </span>
              </Link>
              {c.source === "browser-draft" && (
                <button
                  type="button"
                  onClick={() => handleDelete(c)}
                  title="Delete draft"
                  aria-label={`Delete draft ${c.title || "Untitled contract"}`}
                  className="absolute right-3 top-3 rounded p-1.5 text-ink-faint transition hover:bg-muted hover:text-brand"
                >
                  <Trash className="h-4 w-4" aria-hidden />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <p className="mt-6 text-sm text-ink-soft">
        General information only, not legal advice. Have a lawyer review
        anything before you sign it.
      </p>
    </div>
  );
}
