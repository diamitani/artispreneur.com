/**
 * Backend agent order desk: agents are the intake and order desk.
 * Intake agent validates, registration agent runs the workflow, QA agent
 * verifies, billing agent issues the receipt. This module is the queue and
 * contract layer; live execution rides the existing Cloudflare agent runtime
 * and portal runner. Nothing here fakes a live agent run.
 */
import { idempotencyKey, type RegisterIntake } from "./intake";
import { advanceLedger, failureOutcome, newLedger, type LedgerEntry } from "./marketplace";

export type DeskRole = "intake_agent" | "registration_agent" | "qa_agent" | "billing_receipt_agent";
export const DESKS: Record<DeskRole, { name: string; job: string; runtime: string }> = {
  intake_agent: { name: "Intake agent", job: "Validates completeness, permissions and duplicate one-time setups.", runtime: "Wizard validation plus Cloudflare agent queue contract." },
  registration_agent: { name: "Registration agent", job: "Runs the EIN or P.R.O. guided or autofill workflow and stops for artist review.", runtime: "Portal runner, Playwright over CDP, existing lib/royalties/runner." },
  qa_agent: { name: "QA agent", job: "Verifies filled fields against intake, checks deliverable and redaction.", runtime: "Deterministic checks plus agent eval grade on the order." },
  billing_receipt_agent: { name: "Billing and receipt agent", job: "Quotes, charges or credits, refunds on platform failure, issues the receipt.", runtime: "Marketplace ledger in lib/register-business/marketplace.ts." },
};

export type OrderStatus =
  | "received" | "intake_review" | "needs_info_or_permission" | "queued" | "agent_working"
  | "needs_artist_review_submit" | "submitted" | "confirmation_received" | "complete" | "exception";
export const ORDER_TIMELINE: { status: OrderStatus; label: string; desk: DeskRole }[] = [
  { status: "received", label: "Order received", desk: "intake_agent" },
  { status: "intake_review", label: "Intake review", desk: "intake_agent" },
  { status: "needs_info_or_permission", label: "Needs your info or permission", desk: "intake_agent" },
  { status: "queued", label: "Queued for the registration agent", desk: "registration_agent" },
  { status: "agent_working", label: "Agent working", desk: "registration_agent" },
  { status: "needs_artist_review_submit", label: "Your review and submit tap", desk: "qa_agent" },
  { status: "submitted", label: "Submitted by you", desk: "registration_agent" },
  { status: "confirmation_received", label: "Confirmation received", desk: "qa_agent" },
  { status: "complete", label: "Complete, receipt issued", desk: "billing_receipt_agent" },
];
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  received: ["intake_review", "exception"],
  intake_review: ["needs_info_or_permission", "queued", "exception"],
  needs_info_or_permission: ["intake_review", "exception"],
  queued: ["agent_working", "exception"],
  agent_working: ["needs_artist_review_submit", "exception"],
  needs_artist_review_submit: ["submitted", "exception"],
  submitted: ["confirmation_received", "exception"],
  confirmation_received: ["complete"],
  complete: [],
  exception: ["queued", "needs_info_or_permission"],
};
export function deskFor(status: OrderStatus): DeskRole {
  return ORDER_TIMELINE.find((t) => t.status === status)?.desk ?? "intake_agent";
}

export interface SetupProfile { einComplete: boolean; proComplete: boolean; bankComplete: boolean }
export interface Order {
  orderId: string;
  idempotencyKey: string;
  serviceSlug: string;
  status: OrderStatus;
  assignedDesk: DeskRole;
  ledger: LedgerEntry;
  inputsHash: string;
  redactedSummary: string;
  deliverables: string[];
  confirmationRef: string | null;
  exceptionReason: string | null;
  audit: { at: string; desk: DeskRole; event: string }[];
  createdAt: string;
  updatedAt: string;
}
function hashOf(text: string): string {
  let h = 0;
  for (let n = 0; n < text.length; n++) h = (h * 31 + text.charCodeAt(n)) >>> 0;
  return h.toString(16).padStart(8, "0");
}
export function createOrder(intake: RegisterIntake, serviceSlug: string, amountCents: number, profile: SetupProfile, now: Date): Order {
  if (serviceSlug.startsWith("ein") && profile.einComplete) throw new Error("duplicate_one_time_setup:ein");
  if (serviceSlug.startsWith("pro") && profile.proComplete) throw new Error("duplicate_one_time_setup:pro");
  const key = idempotencyKey(intake);
  return {
    orderId: `ord_${key.slice(4)}_${hashOf(serviceSlug)}`,
    idempotencyKey: key, serviceSlug, status: "received", assignedDesk: "intake_agent",
    ledger: newLedger(key, serviceSlug, amountCents),
    inputsHash: hashOf(JSON.stringify([intake.path, intake.businessName, intake.entityType, intake.proChoice])),
    redactedSummary: `${intake.path.toUpperCase()} setup for ${intake.businessName || intake.stageName || "artist"} (${intake.region || "region pending"})`,
    deliverables: [], confirmationRef: null, exceptionReason: null,
    audit: [{ at: now.toISOString(), desk: "intake_agent", event: "order_received" }],
    createdAt: now.toISOString(), updatedAt: now.toISOString(),
  };
}
export function advanceOrder(o: Order, to: OrderStatus, now: Date, note?: string): Order {
  if (!NEXT[o.status].includes(to)) throw new Error(`invalid_order_transition:${o.status}->${to}`);
  const desk = deskFor(to);
  return {
    ...o, status: to, assignedDesk: desk, updatedAt: now.toISOString(),
    exceptionReason: to === "exception" ? note ?? "exception" : o.exceptionReason,
    audit: [...o.audit, { at: now.toISOString(), desk, event: note ? `${to}:${note}` : to }],
  };
}
/** Platform failure: credit back, guided fallback free, order to exception. */
export function failOrder(o: Order, reason: string, valueDelivered: boolean, now: Date): Order {
  const ledger = failureOutcome(o.ledger, valueDelivered);
  const base = { ...o, ledger };
  return advanceOrder(base, "exception", now, reason);
}
export function completeOrder(o: Order, confirmationRef: string, deliverables: string[], now: Date): Order {
  let cur = o;
  if (cur.status === "submitted") cur = advanceOrder(cur, "confirmation_received", now);
  cur = advanceOrder({ ...cur, confirmationRef, deliverables }, "complete", now);
  let ledger = cur.ledger;
  if (ledger.state === "quoted") ledger = advanceLedger(ledger, "paid");
  if (ledger.state === "paid") ledger = advanceLedger(ledger, "permission_granted");
  if (ledger.state === "permission_granted") ledger = advanceLedger(ledger, "running");
  if (ledger.state === "running") ledger = advanceLedger(ledger, "delivered");
  if (ledger.state === "delivered") ledger = advanceLedger(ledger, "receipt_issued");
  return { ...cur, ledger };
}
/** Verified completion writes back to the artist record and prompts next setup. */
export function applyCompletion(profile: SetupProfile, serviceSlug: string): { profile: SetupProfile; nextPrompt: string } {
  const next = { ...profile };
  if (serviceSlug.startsWith("ein")) next.einComplete = true;
  if (serviceSlug.startsWith("pro")) next.proComplete = true;
  const nextPrompt = !next.einComplete ? "Next setup: EIN registration, free guided."
    : !next.bankComplete ? "Next setup: business bank account checklist."
    : !next.proComplete ? "Next setup: P.R.O. registration, free guide."
    : "Setup complete. Next: catalogue, splits and your first release plan.";
  return { profile: next, nextPrompt };
}
export function buildReceipt(o: Order): string {
  return [
    `# Artispreneur receipt`, ``,
    `Order: ${o.orderId}`, `Service: ${o.serviceSlug}`,
    `Amount: ${o.ledger.amountCents === 0 ? "Free" : `$${(o.ledger.amountCents / 100).toFixed(2)}`}`,
    `Ledger state: ${o.ledger.state}`, `Desk: ${DESKS[o.assignedDesk].name}`,
    `Created: ${o.createdAt}`, `Updated: ${o.updatedAt}`,
    `Inputs hash: ${o.inputsHash}`, `Summary: ${o.redactedSummary}`,
    `Deliverables: ${o.deliverables.join(", ") || "pending"}`,
    `Confirmation reference: ${o.confirmationRef ?? "not provided yet"}`,
    `Refund or credit state: ${o.ledger.state === "credited_back" ? "credited back in full" : o.ledger.state === "refunded" ? "refunded" : "none"}`,
    ``, `Support: reply to your order email or open your workspace order page.`,
    `Nothing was submitted by Artispreneur. You reviewed and submitted on the official site.`,
  ].join("\n");
}
/** Ops console row: no PII in list views. */
export function opsRow(o: Order, now: Date) {
  const ageHours = Math.max(0, (now.getTime() - new Date(o.createdAt).getTime()) / 3600_000);
  return {
    orderId: o.orderId, service: o.serviceSlug, status: o.status, desk: o.assignedDesk,
    sla: ageHours > 48 ? "breach" : ageHours > 24 ? "watch" : "ok",
    exceptionReason: o.exceptionReason, ledgerState: o.ledger.state,
  };
}
export const NOTIFICATION_HOOKS = ["order_received", "needs_info_or_permission", "needs_artist_review_submit", "confirmation_received", "complete_receipt", "exception_credit_back"] as const;

/** One status language across site, dashboard, email and receipt. */
export const SEMANTIC_STATUS: Record<OrderStatus, string> = {
  received: "Intake needed", intake_review: "Intake needed",
  needs_info_or_permission: "Intake needed", queued: "Ready",
  agent_working: "Agent working", needs_artist_review_submit: "Needs your review",
  submitted: "Submitted", confirmation_received: "Submitted",
  complete: "Complete", exception: "Needs attention",
};
export const ARTIST_JOBS = ["Start your business", "Protect your music", "Release", "Collect royalties", "Grow audience", "Book shows"] as const;
export const OBJECT_MODEL = ["Service", "Order", "Intake", "Run", "Deliverable", "Receipt"] as const;
