/**
 * WS9-B: coverage audit run. Extends the WS3 audit gate and royalty_checks
 * model, never forks them: route list and deadline ordering follow
 * lib/activation/audit-gate.ts, lookup links come from
 * lib/royalty-check/check.ts lookupLinks().
 *
 * A run combines (a) MLC API results when configured, (b) operator entered
 * results with citations, then applies the deterministic mismatch rules.
 * Output is cited findings, deadline cases first, plus the operator queue
 * for everything still unchecked. No filing happens here, ever.
 */
import type { ProId } from "@/lib/royalty-check/check";
import { buildLookupQueue, deadlineFirst, runMismatchRules, type LookupTask } from "./model";
import type { Citation, Registration, SpineFinding, SpineWork } from "./types";

export interface AuditRunInput {
  works: SpineWork[];
  pro: ProId;
  operatorRegistrations: Registration[];
  mlcRegistrations: Registration[];
  estimateFor?: (work: SpineWork) => { low: number; high: number; basis: string } | null;
  deadlines?: Parameters<typeof runMismatchRules>[0]["deadlines"];
}

export interface AuditRunResult {
  works: SpineWork[];
  findings: SpineFinding[];
  queue: LookupTask[];
  mlcState: "configured" | "not_configured";
  reportText: string;
}

function mergeRegistrations(works: SpineWork[], regs: Registration[]): SpineWork[] {
  const byWork = new Map<string, Map<Registration["registry"], Registration>>();
  for (const r of regs) {
    const m = byWork.get(r.workKey) ?? new Map<Registration["registry"], Registration>();
    m.set(r.registry, r);
    byWork.set(r.workKey, m);
  }
  return works.map((w) => {
    const extra = byWork.get(w.workKey);
    if (!extra) return w;
    const merged = new Map<Registration["registry"], Registration>(w.registrations.map((r) => [r.registry, r]));
    extra.forEach((v, k) => merged.set(k, v));
    return { ...w, registrations: Array.from(merged.values()) };
  });
}

export function runCoverageAudit(input: AuditRunInput): AuditRunResult {
  const mlcState = input.mlcRegistrations.length > 0 ? "configured" : "not_configured";
  const works = mergeRegistrations(input.works, [
    ...input.operatorRegistrations,
    ...input.mlcRegistrations,
  ]);
  const citationFor = (work: SpineWork, registry: string | null): Citation | null => {
    const reg = registry
      ? work.registrations.find((r) => r.registry === registry)
      : work.registrations[0];
    return reg?.citation ?? work.registrations.find((r) => r.citation)?.citation ?? null;
  };
  const findings = deadlineFirst(
    runMismatchRules({ works, citationFor, estimateFor: input.estimateFor, deadlines: input.deadlines }),
  );
  const queue = buildLookupQueue(works, input.pro);
  const lines: string[] = [
    "Royalty coverage audit",
    "Deadline cases first. Every finding below carries its source and lookup date.",
    "",
  ];
  if (findings.length === 0) {
    lines.push("No cited findings from the data entered so far. Unchecked routes are listed as lookup tasks, not as results.");
  }
  for (const f of findings) {
    const cite = f.citation ? ` Source: ${f.citation.source}, looked up ${f.citation.lookupDate}.` : "";
    const dl = f.deadline ? ` Deadline: ${f.deadline}.` : "";
    const est =
      f.estimatedLowUsd !== null && f.estimatedHighUsd !== null
        ? ` Estimated range: $${f.estimatedLowUsd} to $${f.estimatedHighUsd}. Basis: ${f.estimateBasis ?? "not stated"}.`
        : "";
    lines.push(`- ${f.title}.${dl}${est}${cite}`);
    if (f.detail) lines.push(`  ${f.detail}`);
  }
  if (mlcState === "not_configured") {
    lines.push("", "The MLC route reports: lookup not configured. Enroll in The MLC Data Access Hub to enable API lookups. Other routes use the operator lookup queue.");
  }
  lines.push("", "Nothing in this report files anything. Filing drafts, when prepared, are saved as approval gated drafts for your review.");
  return { works, findings, queue, mlcState, reportText: lines.join("\n") };
}
