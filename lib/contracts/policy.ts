/**
 * WS10 policy gate (Erin): splits must total 100 percent and be fully
 * signed before a release or track can enter the registration workflow.
 *
 * Pure and client-safe. The reason strings are user-facing display data:
 * they say exactly what is missing, with the artist's own numbers.
 */

export interface SplitSignerState {
  name?: string;
  email?: string;
  signed: boolean;
}

export interface RegistrationGateInput {
  /** Total of the relevant split column (publishing first, master as fallback). */
  splitsTotalPercent: number | null | undefined;
  signers: readonly SplitSignerState[];
}

export interface RegistrationGateResult {
  allowed: boolean;
  blocked: boolean;
  /** Every specific block reason, in check order. Empty when allowed. */
  reasons: string[];
  splitsTotal: number | null;
  signedCount: number;
  totalCount: number;
  /** Short signer progress label, for example "2 of 3 signed". */
  signerLabel: string;
}

export function formatPercent(n: number): string {
  const r = Math.round(n * 100) / 100;
  return Number.isInteger(r) ? String(r) : String(r);
}

export function totalFromShares(shares: readonly number[]): number {
  return Math.round(shares.reduce((s, v) => s + (Number.isFinite(v) ? v : 0), 0) * 100) / 100;
}

/**
 * The gate. Blocked when:
 *   - there is no split total on file, or the total is not 100 percent, or
 *   - there are no signers on file, or not every signer has signed.
 */
export function checkRegistrationGate(input: RegistrationGateInput): RegistrationGateResult {
  const reasons: string[] = [];
  const total =
    input.splitsTotalPercent === null || input.splitsTotalPercent === undefined || !Number.isFinite(input.splitsTotalPercent)
      ? null
      : Math.round(input.splitsTotalPercent * 100) / 100;
  const totalCount = input.signers.length;
  const signedCount = input.signers.filter((s) => s.signed).length;

  if (total === null) {
    reasons.push("No splits on file, need 100%");
  } else if (Math.abs(total - 100) > 0.01) {
    reasons.push(`Splits total ${formatPercent(total)}%, need 100%`);
  }

  if (totalCount === 0) {
    reasons.push("No co-writers have been sent a split sheet to sign");
  } else if (signedCount < totalCount) {
    reasons.push(`${signedCount} of ${totalCount} co-writers have signed`);
  }

  const allowed = reasons.length === 0;
  return {
    allowed,
    blocked: !allowed,
    reasons,
    splitsTotal: total,
    signedCount,
    totalCount,
    signerLabel: `${signedCount} of ${totalCount} signed`,
  };
}

/** Build gate input from catalog_splits rows (the spine shape in migration 009). */
export function gateInputFromCatalogSplits(
  rows: readonly {
    publishing_percentage?: number | string | null;
    master_percentage?: number | string | null;
    signature_status?: string | null;
    collaborator_email?: string | null;
    collaborator_name?: string | null;
  }[],
): RegistrationGateInput {
  const pub = totalFromShares(rows.map((r) => Number(r.publishing_percentage ?? 0)));
  const master = totalFromShares(rows.map((r) => Number(r.master_percentage ?? 0)));
  return {
    splitsTotalPercent: rows.length === 0 ? null : pub > 0 ? pub : master,
    signers: rows.map((r) => ({
      name: r.collaborator_name ?? undefined,
      email: r.collaborator_email ?? undefined,
      signed: r.signature_status === "signed",
    })),
  };
}

export function checkCatalogSplitsGate(
  rows: Parameters<typeof gateInputFromCatalogSplits>[0],
): RegistrationGateResult {
  return checkRegistrationGate(gateInputFromCatalogSplits(rows));
}
