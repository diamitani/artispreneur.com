/**
 * Contracts adapter — SAMPLE records + browser-only drafts.
 *
 * There is no contracts API or table in this codebase (verified
 * 2026-11-18: contract work today runs through the agent's Contract
 * Assistant service and the create_document tool, whose output downloads
 * from chat — nothing persists server-side). Nothing here is live:
 *
 *   - SAMPLE_CONTRACTS: fixed sample shapes, labelled SAMPLE in the UI.
 *   - Drafts: saved in THIS BROWSER via localStorage, honestly labelled
 *     exactly like projects (lib/agent/projects.ts). They are not shared,
 *     not backed up, and not legal records.
 *
 * TODO (contracts backend — not built):
 *   - A contracts table + authenticated /api/contracts route + Storage
 *     for signed PDFs. Until then: no sending, no e-signature, no
 *     "signed" state that means anything outside this browser. The
 *     status field is a local label only.
 *   - Rich-text editing: TipTap is PROPOSED (see build notes) and NOT
 *     installed. The editor shell uses structured fields + a plain
 *     textarea on purpose — no contenteditable, no fake toolbar.
 *   - Content rule (matches the existing Contract Assistant copy):
 *     general information only, not legal advice. Keep the disclaimer
 *     in the editor.
 */

export type ContractType =
  | "split-sheet"
  | "collab-agreement"
  | "license-brief"
  | "booking-agreement"
  | "other";

export type ContractStatus = "draft" | "in-review" | "sent" | "signed";

export const CONTRACT_TYPES: { value: ContractType; label: string }[] = [
  { value: "split-sheet", label: "Split sheet" },
  { value: "collab-agreement", label: "Collab agreement" },
  { value: "license-brief", label: "License brief" },
  { value: "booking-agreement", label: "Booking agreement" },
  { value: "other", label: "Other" },
];

export const CONTRACT_STATUSES: { value: ContractStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "in-review", label: "In review" },
  { value: "sent", label: "Sent" },
  { value: "signed", label: "Signed" },
];

export interface ContractRecord {
  id: string;
  title: string;
  counterparty: string;
  type: ContractType;
  status: ContractStatus;
  /** Plain-text body. Structured placeholder until TipTap is approved. */
  body: string;
  updatedAt: string;
  /** "sample" = fixed sample shape. "browser-draft" = localStorage only. */
  source: "sample" | "browser-draft";
}

export function contractTypeLabel(type: ContractType): string {
  return CONTRACT_TYPES.find((t) => t.value === type)?.label ?? "Other";
}

export function contractStatusLabel(status: ContractStatus): string {
  return CONTRACT_STATUSES.find((s) => s.value === status)?.label ?? status;
}

export const SAMPLE_CONTRACTS: ContractRecord[] = [
  {
    id: "sample-split-sheet",
    title: "Split Sheet — Midnight Run",
    counterparty: "Sample collaborator",
    type: "split-sheet",
    status: "in-review",
    body: "SAMPLE — Split sheet outline.\n\n1. Writers and their shares (must total 100%).\n2. Publisher information, if any.\n3. Recording details: title, date, studio.\n4. Signatures and dates.\n\nThis sample holds structure only. Fill in real names, shares, and terms before anyone relies on it.",
    updatedAt: "2026-11-08T18:05:00.000Z",
    source: "sample",
  },
  {
    id: "sample-collab",
    title: "Collab Agreement — EP Feature",
    counterparty: "Sample featured artist",
    type: "collab-agreement",
    status: "draft",
    body: "SAMPLE — Collaboration outline.\n\n1. Who is collaborating, and on what track.\n2. What each person contributes (vocals, production, writing).\n3. How splits and credits work.\n4. Release approval and promotion duties.\n\nThis sample holds structure only. General information, not legal advice.",
    updatedAt: "2026-11-06T12:00:00.000Z",
    source: "sample",
  },
  {
    id: "sample-license",
    title: "License Brief — Sync Pitch",
    counterparty: "Sample music supervisor",
    type: "license-brief",
    status: "sent",
    body: "SAMPLE — License brief outline.\n\n1. Track, rights holders, and contact.\n2. Intended use (media, term, territory).\n3. Fee range and approval process.\n\nThis sample holds structure only. No license was granted by this record.",
    updatedAt: "2026-11-02T09:30:00.000Z",
    source: "sample",
  },
];

/* ------------------------------------------------------------------ */
/*  Browser-only draft store (same honesty pattern as projects.ts)     */
/* ------------------------------------------------------------------ */

const DRAFTS_KEY = "artispreneur-contract-drafts-v1";

function uid(): string {
  return `draft-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function loadContractDrafts(): ContractRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ContractRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveContractDrafts(drafts: ContractRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
  } catch {
    /* storage full or unavailable — draft stays in memory only */
  }
}

export function newContractDraft(): ContractRecord {
  return {
    id: uid(),
    title: "",
    counterparty: "",
    type: "split-sheet",
    status: "draft",
    body: "",
    updatedAt: new Date().toISOString(),
    source: "browser-draft",
  };
}

/** Insert or replace a draft. Returns the saved record. */
export function upsertContractDraft(record: ContractRecord): ContractRecord {
  const next: ContractRecord = {
    ...record,
    source: "browser-draft",
    updatedAt: new Date().toISOString(),
  };
  const drafts = loadContractDrafts();
  const idx = drafts.findIndex((d) => d.id === next.id);
  if (idx >= 0) drafts[idx] = next;
  else drafts.unshift(next);
  saveContractDrafts(drafts);
  return next;
}

export function deleteContractDraft(id: string): void {
  saveContractDrafts(loadContractDrafts().filter((d) => d.id !== id));
}

/** Sample + drafts combined, drafts first. Pure given the draft list. */
export function allContracts(drafts: ContractRecord[]): ContractRecord[] {
  return [...drafts, ...SAMPLE_CONTRACTS];
}

export function findContract(
  id: string,
  drafts: ContractRecord[],
): ContractRecord | null {
  return allContracts(drafts).find((c) => c.id === id) ?? null;
}
