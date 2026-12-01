/**
 * Comped accounts (pure, no I/O — unit-tested).
 *
 * Patrick's call (2026-11-25, iMessage): the first paying customer's $20 is
 * invested back into his own account as model credit. Comped users run on a
 * low-cost paid model; real USD cost is tracked per turn in the credit
 * ledger (bookkeeping only, wallets untouched). When the grant runs out the
 * overage simply bills to the platform AI Gateway balance Patrick already
 * pays, with automatic email alerts to him, plus a daily emailed report.
 */
export interface CompAccount {
  /** Sign-in email, lowercase. */
  email: string;
  /** The grant Patrick is funding, in USD of model list price. */
  grantUsd: number;
  /** credit_ledger ref that namespaces this comp's usage rows. */
  ref: string;
  label: string;
}

/** Where comp alerts and the daily report go: Patrick's deliverables address. */
export const COMP_OWNER_EMAIL = "patrick.diamitani@gmail.com";

/** Jonathan Lopez, first paying customer (All-Access, 2026-11-25). */
export const COMP_ACCOUNTS: readonly CompAccount[] = [
  {
    email: "itswho401@gmail.com",
    grantUsd: 20,
    ref: "comp-first-customer-2026-11-25",
    label: "First customer comp",
  },
];

export function compAccountFor(email: string | null | undefined): CompAccount | undefined {
  const normalized = email?.trim().toLowerCase();
  if (!normalized) return undefined;
  return COMP_ACCOUNTS.find((a) => a.email === normalized);
}

/**
 * The model comped accounts run on. Low-cost class per Patrick ("Qwen, Kimi
 * etc"); the default is the verified gateway low-cost model, overridable by
 * env once a Qwen/Kimi gateway id is verified on the account.
 */
export function compModelId(env: Record<string, string | undefined> = process.env): string {
  return env.ARTISPRENEUR_COMP_MODEL?.trim() || "google/gemini-3.8-flash";
}

/**
 * The model a comped account's turn runs on. The pin is only the Auto
 * default: a comped user who picks a model in the picker gets that model,
 * and the turn's real gateway cost is still tracked against their grant
 * (Patrick, 2026-11-28: "let his account pick any model within his $20").
 * Returns null for non-comped accounts so callers keep their own logic.
 */
export function resolveCompModelId(
  comp: CompAccount | undefined,
  selectedModel: string | null | undefined,
  env: Record<string, string | undefined> = process.env,
): string | null {
  if (!comp) return null;
  return selectedModel ?? compModelId(env);
}

export type CompAlertKind = "warning" | "exhausted" | "overage";

export interface CompAlert {
  kind: CompAlertKind;
  /** Spend level (USD) that was crossed. */
  atUsd: number;
}

const WARNING_FRACTION = 0.8;
const OVERAGE_STEP_USD = 10;

/**
 * The highest alert mark crossed between two spend totals, or null. Marks:
 * 80% of the grant (warning), 100% (exhausted), then every $10 past the
 * grant (overage). Returning only the highest keeps one email per turn.
 */
export function crossedCompAlert(prevUsd: number, nextUsd: number, grantUsd: number): CompAlert | null {
  if (!(nextUsd > prevUsd) || grantUsd <= 0) return null;
  const marks: CompAlert[] = [
    { kind: "warning", atUsd: grantUsd * WARNING_FRACTION },
    { kind: "exhausted", atUsd: grantUsd },
  ];
  if (nextUsd > grantUsd) {
    const topStep = Math.floor((nextUsd - grantUsd) / OVERAGE_STEP_USD);
    for (let s = 1; s <= topStep; s++) {
      marks.push({ kind: "overage", atUsd: grantUsd + s * OVERAGE_STEP_USD });
    }
  }
  const crossed = marks.filter((m) => prevUsd < m.atUsd - 1e-9 && m.atUsd <= nextUsd + 1e-9);
  return crossed.length ? crossed[crossed.length - 1] : null;
}

export interface CompReportRow {
  email: string;
  label: string;
  grantUsd: number;
  totalUsd: number;
  yesterdayUsd: number;
  models: string[];
  /** Set when tracking could not be read (e.g. the ledger table is missing on prod). */
  note?: string;
}

/** The daily report body (plain text, phone-readable). */
export function buildCompReportText(rows: readonly CompReportRow[], date: string): string {
  const lines: string[] = [
    `Comp model spend — daily report (${date})`,
    "",
  ];
  if (!rows.length) lines.push("No comped accounts.");
  for (const row of rows) {
    const remaining = Math.max(0, row.grantUsd - row.totalUsd);
    const overage = Math.max(0, row.totalUsd - row.grantUsd);
    lines.push(`${row.label}: ${row.email}`);
    lines.push(`  Yesterday: $${row.yesterdayUsd.toFixed(4)}   Total: $${row.totalUsd.toFixed(4)} of $${row.grantUsd.toFixed(2)}`);
    lines.push(
      overage > 0
        ? `  Grant used up. Overage billed to the platform so far: $${overage.toFixed(4)}`
        : `  Remaining on grant: $${remaining.toFixed(4)}`,
    );
    lines.push(`  Models: ${row.models.length ? row.models.join(", ") : "no usage yet"}`);
    if (row.note) lines.push(`  Note: ${row.note}`);
    lines.push("");
  }
  lines.push(
    "The process: each comped account runs on a low-cost model. Every chat turn's real model cost is recorded against its grant. You get an automatic email at 80% of the grant, when it is used up, and at every $10 past it. Past the grant, usage bills to the platform AI Gateway balance automatically. This report lands daily.",
  );
  return lines.join("\n");
}
