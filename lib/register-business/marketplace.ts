/**
 * Marketplace model: every workflow or agent run is a purchasable service.
 * Free wedge skills (EIN guided setup, P.R.O. guide, intake packet) stay
 * free. Paid runs are flat per outcome. Prices here are PROPOSED config
 * until Patrick approves them; nothing here creates Stripe products or
 * charges anyone. Canonical product slugs live in lib/products.ts.
 */
export type PriceModel = "free" | "flat_per_outcome" | "credits" | "subscription_included";
export interface MarketplaceService {
  slug: string;
  name: string;
  category: string;
  outcome: string;
  inputs: string[];
  deliverable: string;
  runtime: string;
  freeBoundary: string;
  priceModel: PriceModel;
  /** Proposed price in cents. Null means price pending Patrick approval. */
  proposedPriceCents: number | null;
  priceStatus: "free" | "proposed" | "pending_decision";
  includedInSubscription: boolean;
  href: string;
  flagship?: boolean;
}
export const MARKETPLACE_SERVICES: MarketplaceService[] = [
  { slug: "ein-guided-setup", name: "EIN Guided Setup", category: "Business setup", outcome: "Your EIN application completed by you on the official IRS site, answer by answer.", inputs: ["Entity type", "Business name and address", "Responsible party basics"], deliverable: "Guided screens, copy-ready answers, printable packet, confirmation checklist.", runtime: "About 15 minutes, one IRS session.", freeBoundary: "Free forever. The IRS charges nothing and neither do we for guidance.", priceModel: "free", proposedPriceCents: 0, priceStatus: "free", includedInSubscription: true, href: "/register-business", flagship: true },
  { slug: "pro-guide", name: "P.R.O. Guide", category: "Business setup", outcome: "The right P.R.O. chosen and your registration packet prepared.", inputs: ["Writer or publisher role", "Existing membership", "Catalog readiness"], deliverable: "Choice guidance, packet, official join checklist.", runtime: "About 10 minutes.", freeBoundary: "Free guide and packet. Paid only if you want autofill execution.", priceModel: "free", proposedPriceCents: 0, priceStatus: "free", includedInSubscription: true, href: "/register-business", flagship: true },
  { slug: "ein-autofill-run", name: "EIN Autofill Run", category: "Business setup", outcome: "Official IRS form filled for you, stopped at your review and submit tap.", inputs: ["Completed intake", "Autofill permission", "You enter SSN or ITIN yourself"], deliverable: "Filled form review, redacted screenshot, guided fallback if automation fails.", runtime: "One browser session, artist present.", freeBoundary: "Guided setup stays free if autofill fails before value is delivered. No charge for the fallback.", priceModel: "flat_per_outcome", proposedPriceCents: 1900, priceStatus: "proposed", includedInSubscription: true, href: "/register-business", flagship: true },
  { slug: "pro-registration-run", name: "P.R.O. Registration Run", category: "Publishing and P.R.O.", outcome: "ASCAP or BMI application filled for you, stopped at your review and submit tap.", inputs: ["Completed intake", "Autofill permission", "Tax ID in secure form or takeover"], deliverable: "Filled application review, confirmation capture, workspace record.", runtime: "One browser session, artist present.", freeBoundary: "Guide and packet free. Execution run is the paid outcome.", priceModel: "flat_per_outcome", proposedPriceCents: 2900, priceStatus: "proposed", includedInSubscription: true, href: "/register-business", flagship: true },
  { slug: "create-an-epk", name: "EPK Builder", category: "Studio", outcome: "A bookable electronic press kit in one link.", inputs: ["Music links", "Bio facts", "Photos"], deliverable: "One-sheet or full EPK package.", runtime: "Same day.", freeBoundary: "Account free. EPK is a paid product at artistepks.com, $19.99 one-sheet, $29 full.", priceModel: "flat_per_outcome", proposedPriceCents: 1999, priceStatus: "proposed", includedInSubscription: false, href: "https://artistepks.com" },
  { slug: "create-split-sheet-agreement", name: "Split Sheet Agreement", category: "Contracts", outcome: "Ownership written down per song, ready to sign.", inputs: ["Writers and shares", "Song details"], deliverable: "Split sheet document in your Vault.", runtime: "Minutes.", freeBoundary: "Preview free. Finished document is the paid outcome or subscription included.", priceModel: "flat_per_outcome", proposedPriceCents: 900, priceStatus: "proposed", includedInSubscription: true, href: "/marketplace" },
  { slug: "register-tracks-with-pro", name: "Track Registration Run", category: "Publishing and P.R.O.", outcome: "Works registered with your P.R.O. so royalties find you.", inputs: ["Catalogue metadata", "Writer splits", "P.R.O. membership"], deliverable: "Registration receipts per work.", runtime: "Per batch of works.", freeBoundary: "Catalogue import free. Registration execution is paid per batch.", priceModel: "flat_per_outcome", proposedPriceCents: null, priceStatus: "pending_decision", includedInSubscription: true, href: "/marketplace" },
  { slug: "claim-tracks-with-pro", name: "Unclaimed Royalties Run", category: "Publishing and P.R.O.", outcome: "Unclaimed royalties matched and claim prepared for your approval.", inputs: ["Catalogue", "P.R.O. membership"], deliverable: "Match report and prepared claim.", runtime: "Per sweep.", freeBoundary: "Match preview free. Claim execution is the paid outcome.", priceModel: "flat_per_outcome", proposedPriceCents: null, priceStatus: "pending_decision", includedInSubscription: true, href: "/marketplace" },
];
export function serviceBySlug(slug: string) { return MARKETPLACE_SERVICES.find((s) => s.slug === slug); }
export function priceLabel(s: MarketplaceService): string {
  if (s.priceStatus === "free") return "Free";
  if (s.proposedPriceCents === null) return "Price pending";
  return `$${(s.proposedPriceCents / 100).toFixed(2).replace(/\.00$/, "")} proposed`;
}

/** Entitlement: never double-charge a subscriber for an included run. */
export type BuyerKind = "guest" | "free_account" | "subscriber" | "label_seat";
export interface EntitlementInput { service: MarketplaceService; buyer: BuyerKind; creditsBalance: number; alreadyPurchased: boolean; byok: boolean }
export interface EntitlementDecision { allowed: boolean; charge: "none" | "one_off" | "credits" | "checkout_required"; reason: string; amountCents: number }
export function decideEntitlement(i: EntitlementInput): EntitlementDecision {
  const s = i.service;
  if (s.priceModel === "free" || s.proposedPriceCents === 0) return { allowed: true, charge: "none", reason: "Free wedge skill.", amountCents: 0 };
  if (i.alreadyPurchased) return { allowed: true, charge: "none", reason: "Already purchased. Idempotent run, no duplicate charge.", amountCents: 0 };
  if ((i.buyer === "subscriber" || i.buyer === "label_seat") && s.includedInSubscription) {
    return { allowed: true, charge: "none", reason: "Included in your subscription. No double charge.", amountCents: 0 };
  }
  const price = s.proposedPriceCents ?? 0;
  const byokDiscount = i.byok ? Math.round(price * 0.2) : 0;
  const amount = Math.max(0, price - byokDiscount);
  if (i.creditsBalance >= amount && amount > 0) return { allowed: true, charge: "credits", reason: i.byok ? "Credits with bring-your-own-key discount." : "Paid with credits.", amountCents: amount };
  if (i.buyer === "guest") return { allowed: false, charge: "checkout_required", reason: "Buy this one service, no subscription needed. Free account created at checkout, then your run opens in your workspace.", amountCents: amount };
  return { allowed: false, charge: "checkout_required", reason: "One-off purchase or credits needed. No subscription required.", amountCents: amount };
}

/** Paid run ledger: quote, pay, permission, run, deliverable, receipt. */
export type LedgerState = "quoted" | "paid" | "permission_granted" | "running" | "delivered" | "receipt_issued" | "credited_back" | "refunded";
export interface LedgerEntry { idempotencyKey: string; serviceSlug: string; amountCents: number; state: LedgerState; history: LedgerState[] }
export function newLedger(idempotencyKey: string, serviceSlug: string, amountCents: number): LedgerEntry {
  return { idempotencyKey, serviceSlug, amountCents, state: "quoted", history: ["quoted"] };
}
const LEDGER_NEXT: Record<LedgerState, LedgerState[]> = {
  quoted: ["paid"], paid: ["permission_granted", "credited_back", "refunded"],
  permission_granted: ["running", "credited_back"], running: ["delivered", "credited_back"],
  delivered: ["receipt_issued"], receipt_issued: [], credited_back: [], refunded: [],
};
export function advanceLedger(e: LedgerEntry, to: LedgerState): LedgerEntry {
  if (!LEDGER_NEXT[e.state].includes(to)) throw new Error(`invalid_ledger_transition:${e.state}->${to}`);
  return { ...e, state: to, history: [...e.history, to] };
}
/**
 * Platform failure before value delivered credits back in full, and the
 * guided free fallback is never charged. Failure after delivery does not.
 */
export function failureOutcome(e: LedgerEntry, valueDelivered: boolean): LedgerEntry {
  if (valueDelivered) return e;
  if (["paid", "permission_granted", "running"].includes(e.state)) return advanceLedger(e, "credited_back");
  return e;
}

/** General service registry: every offering plugs into the same order spine. */
export type FulfillmentMode = "instant_tool" | "agent_draft_approval" | "agent_browser_run" | "campaign_batches" | "human_partner_exception";
export type RiskTier = "green_auto" | "yellow_artist_approval" | "red_human_or_guided";
export type ServiceState = "live" | "local" | "stub" | "blocked";
export interface ServiceManifest {
  slug: string; desk: string; fulfillment: FulfillmentMode; risk: RiskTier;
  state: ServiceState; intakeSchema: string[]; contextReused: string[];
  permissions: string[]; qaChecks: string[]; sla: string; fallback: string;
}
export const SERVICE_REGISTRY: ServiceManifest[] = [
  { slug: "ein-guided-setup", desk: "Business setup desk", fulfillment: "instant_tool", risk: "red_human_or_guided", state: "local", intakeSchema: ["entity", "business name", "address"], contextReused: ["artist record", "business profile"], permissions: ["store_intake"], qaChecks: ["duplicate EIN check", "secret rejection"], sla: "Instant", fallback: "Printable packet" },
  { slug: "ein-autofill-run", desk: "Registration desk", fulfillment: "agent_browser_run", risk: "yellow_artist_approval", state: "blocked", intakeSchema: ["entity", "responsible party basics"], contextReused: ["business profile"], permissions: ["autofill_official_site", "launch_browser_automation"], qaChecks: ["filled fields match intake", "no submit step", "masked screenshot"], sla: "One session, artist present", fallback: "Guided setup, no charge" },
  { slug: "pro-guide", desk: "Rights desk", fulfillment: "instant_tool", risk: "green_auto", state: "local", intakeSchema: ["role", "existing membership", "catalog readiness"], contextReused: ["catalogue", "rights graph"], permissions: ["store_intake"], qaChecks: ["one writer society guidance"], sla: "Instant", fallback: "Packet" },
  { slug: "pro-registration-run", desk: "Rights desk", fulfillment: "agent_browser_run", risk: "yellow_artist_approval", state: "blocked", intakeSchema: ["role", "publisher name"], contextReused: ["catalogue", "splits"], permissions: ["autofill_official_site", "launch_browser_automation"], qaChecks: ["filled fields match intake", "artist submit tap"], sla: "One session, artist present", fallback: "Guided packet, credit back" },
  { slug: "create-an-epk", desk: "Studio desk", fulfillment: "agent_draft_approval", risk: "yellow_artist_approval", state: "live", intakeSchema: ["music links", "bio facts", "photos"], contextReused: ["catalogue", "artist profile"], permissions: ["store_intake", "save_outcome_documents"], qaChecks: ["facts only from artist", "links resolve"], sla: "Same day", fallback: "Draft revision" },
  { slug: "create-split-sheet-agreement", desk: "Contracts desk", fulfillment: "agent_draft_approval", risk: "yellow_artist_approval", state: "local", intakeSchema: ["writers", "shares"], contextReused: ["catalogue", "splits"], permissions: ["store_intake"], qaChecks: ["shares total 100", "names match catalogue"], sla: "Minutes", fallback: "Manual template" },
  { slug: "register-tracks-with-pro", desk: "Rights desk", fulfillment: "agent_browser_run", risk: "yellow_artist_approval", state: "stub", intakeSchema: ["works", "splits"], contextReused: ["catalogue", "rights graph"], permissions: ["autofill_official_site"], qaChecks: ["splits total 100", "receipt per work"], sla: "Per batch", fallback: "Bulk template export" },
  { slug: "claim-tracks-with-pro", desk: "Rights desk", fulfillment: "campaign_batches", risk: "yellow_artist_approval", state: "stub", intakeSchema: ["catalogue"], contextReused: ["catalogue", "directory"], permissions: ["store_intake"], qaChecks: ["match confidence", "artist approves claim"], sla: "Per sweep", fallback: "Match report only" },
];
export function manifestFor(slug: string) { return SERVICE_REGISTRY.find((m) => m.slug === slug); }
/** Artie front desk router: chat intent or marketplace click becomes an order. */
export function routeIntent(text: string): { serviceSlug: string; desk: string; next: string } | null {
  const t = text.toLowerCase();
  const pick = (slug: string, next: string) => ({ serviceSlug: slug, desk: manifestFor(slug)?.desk ?? "Intake agent", next });
  if (/\bein\b|employer identification/.test(t)) return pick(/fill|do it for me|autofill/.test(t) ? "ein-autofill-run" : "ein-guided-setup", "Quote and intake");
  if (/ascap|bmi|sesac|socan|p\.?r\.?o\.?|performing rights/.test(t)) return pick(/register|join|sign up/.test(t) ? "pro-registration-run" : "pro-guide", "Quote and intake");
  if (/epk|press kit/.test(t)) return pick("create-an-epk", "Quote and intake");
  if (/split/.test(t)) return pick("create-split-sheet-agreement", "Quote and intake");
  if (/unclaimed|claim.*royalt/.test(t)) return pick("claim-tracks-with-pro", "Quote and intake");
  if (/register.*(track|song|work)/.test(t)) return pick("register-tracks-with-pro", "Quote and intake");
  return null;
}
/** Intake asks only missing fields; known context is prefilled with provenance. */
export function missingIntakeFields(m: ServiceManifest, known: Record<string, string>): string[] {
  return m.intakeSchema.filter((f) => !known[f]?.trim());
}
