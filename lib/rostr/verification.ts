/** A verifier's receipt is evidence, not a model's self-reported "done".
 * Future workers must persist real source observations before invoking this
 * gate. Jev scores can recommend review but cannot create evidence. */
export type EvidenceKind = "test" | "schema" | "source_readback" | "human_review";
export type CheckState = "passed" | "failed" | "not_run";
export interface VerificationCheck {
  criterion: string;
  state: CheckState;
  kind: EvidenceKind;
  /** A source record or artifact ID the verifier can inspect independently. */
  evidenceId?: string;
  /** A rejected claim remains visible in the receipt. */
  rejectionReason?: string;
}
export interface VerificationReceipt {
  objective: string;
  complete: boolean;
  checks: VerificationCheck[];
  unverified: string[];
  rejected: string[];
}

export function verifyCompletion(
  objective: string,
  criteria: readonly string[],
  checks: readonly VerificationCheck[],
): VerificationReceipt {
  const unique = new Set(criteria);
  if (!objective.trim() || !criteria.length || unique.size !== criteria.length ||
      criteria.some((c) => !c.trim())) throw new Error("invalid verification contract");
  const duplicates = new Set<string>();
  for (const check of checks) {
    if (!unique.has(check.criterion) || duplicates.has(check.criterion)) throw new Error("invalid verification check");
    duplicates.add(check.criterion);
  }
  const mapped = criteria.map((criterion) => checks.find((c) => c.criterion === criterion) ?? {
    criterion, state: "not_run" as const, kind: "source_readback" as const,
  });
  const supported = (check: VerificationCheck) =>
    check.state === "passed" && Boolean(check.evidenceId?.trim()) && !check.rejectionReason?.trim();
  return {
    objective,
    complete: mapped.every(supported),
    checks: mapped,
    unverified: mapped.filter((c) => !supported(c)).map((c) => c.criterion),
    rejected: mapped.filter((c) => c.state === "failed" || Boolean(c.rejectionReason?.trim()))
      .map((c) => c.criterion),
  };
}
