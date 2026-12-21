import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  EMPTY_INTAKE, NO_PERMISSIONS, autofillReady, buildPacket, canTransition,
  einGuidedSteps, grantPermissions, idempotencyKey, permissionActive,
  retryDelayMs, revokePermissions, transition, validateIntake, type RegisterIntake,
} from "../lib/register-business/intake";
import { classifyError, dryRunFixture, planForIntake, stopBeforeSubmit } from "../lib/register-business/automation";
import { EIN_GUIDE, PRO_GUIDE, PRO_OFFICIAL_LINKS } from "../lib/register-business/guided";
import { decideEntitlement, serviceBySlug, newLedger, advanceLedger, failureOutcome } from "../lib/register-business/marketplace";
import { advanceOrder, applyCompletion, buildReceipt, completeOrder, createOrder, failOrder, opsRow, SEMANTIC_STATUS } from "../lib/register-business/order-desk";

const intake: RegisterIntake = {
  ...EMPTY_INTAKE, legalFirstName: "Pat", legalLastName: "Dia", stageName: "Pat Dia",
  email: "pat@example.com", phone: "312-555-0100", addressLine1: "1 Main St", city: "Chicago",
  region: "IL", postalCode: "60626", entityType: "single_member_llc", businessName: "Pat Dia Music LLC",
  formationState: "Illinois", formationComplete: "yes", existingEin: "no", reason: "banking",
  activity: "Music recording and performance", employeesExpected: "no", startDate: "2026-12-20",
  proRole: "writer", proChoice: "ascap", existingMembership: "no", catalogReady: "released",
};
const now = new Date("2026-12-20T22:00:00Z");
const fullGrant = () => grantPermissions({ store_intake: true, autofill_official_site: true, launch_browser_automation: true, save_outcome_documents: true }, now);

test("validation passes clean intake and rejects secrets", () => {
  assert.equal(validateIntake(intake).length, 0);
  const bad = { ...intake, businessName: "123-45-6789" };
  assert.ok(validateIntake(bad).some((e) => /Never enter/.test(e.message)));
  assert.ok(validateIntake({ ...intake, existingEin: "yes" }).some((e) => /duplicate/.test(e.message)));
});

test("permissions are separate, expiring and revocable", () => {
  const g = grantPermissions({ ...NO_PERMISSIONS, store_intake: true }, now, 1);
  assert.equal(permissionActive(g, "store_intake", now), true);
  assert.equal(permissionActive(g, "autofill_official_site", now), false);
  assert.equal(permissionActive(g, "store_intake", new Date(now.getTime() + 2 * 3600_000)), false);
  assert.equal(permissionActive(revokePermissions(g, now), "store_intake", now), false);
  assert.equal(autofillReady(intake, g, now).ready, false);
  assert.equal(autofillReady(intake, fullGrant(), now).ready, true);
});

test("state machine never skips artist review", () => {
  assert.equal(canTransition("automation_filling", "submitted_by_artist"), false);
  assert.equal(transition("automation_filling", "needs_artist_review"), "needs_artist_review");
  assert.throws(() => transition("intake", "workspace_update"));
  assert.equal(transition("automation_filling", "guided_fallback"), "guided_fallback");
});

test("guided EIN steps and packet carry exact answers, no secrets", () => {
  const steps = einGuidedSteps(intake);
  assert.equal(steps.length, 7);
  assert.ok(steps.some((s) => s.answer.includes("Pat Dia Music LLC")));
  const packet = buildPacket(intake, fullGrant());
  assert.ok(packet.includes("Nothing has been filed"));
  assert.ok(!/\d{3}-\d{2}-\d{4}/.test(packet));
  assert.equal(idempotencyKey(intake), idempotencyKey({ ...intake }));
});

test("autofill plan stops before submit and dry-runs on fixture", async () => {
  const plan = planForIntake(intake, "u1");
  assert.equal(plan.steps.some((s) => s.op === "submit"), false);
  assert.equal(stopBeforeSubmit(plan).steps.at(-1)?.op, "pause");
  const run = await dryRunFixture(intake);
  assert.equal(run.submitAttempted, false);
  assert.equal(run.pauseReason, "review");
  assert.ok(run.filledFields.length >= 2);
});

test("failure injection: selector drift classifies and recovers to guided", async () => {
  const run = await dryRunFixture(intake, { failOnFillOf: "First name" });
  assert.equal(run.status, "failed");
  assert.equal(classifyError("locator.fill: element not found"), "selector_drift");
  assert.equal(classifyError("captcha required"), "captcha_pause");
  assert.equal(retryDelayMs(0, "timeout"), 1000);
  assert.equal(retryDelayMs(0, "selector_drift"), null);
});

test("marketplace entitlement: free, one-off, subscriber, credits, guest", () => {
  const free = serviceBySlug("ein-guided-setup")!;
  const paid = serviceBySlug("ein-autofill-run")!;
  assert.equal(decideEntitlement({ service: free, buyer: "guest", creditsBalance: 0, alreadyPurchased: false, byok: false }).charge, "none");
  assert.equal(decideEntitlement({ service: paid, buyer: "subscriber", creditsBalance: 0, alreadyPurchased: false, byok: false }).amountCents, 0);
  assert.equal(decideEntitlement({ service: paid, buyer: "free_account", creditsBalance: 5000, alreadyPurchased: false, byok: false }).charge, "credits");
  assert.equal(decideEntitlement({ service: paid, buyer: "guest", creditsBalance: 0, alreadyPurchased: false, byok: false }).charge, "checkout_required");
  assert.equal(decideEntitlement({ service: paid, buyer: "free_account", creditsBalance: 0, alreadyPurchased: true, byok: false }).charge, "none");
  assert.ok(decideEntitlement({ service: paid, buyer: "free_account", creditsBalance: 5000, alreadyPurchased: false, byok: true }).amountCents < 1900);
});

test("ledger credits back on platform failure before value", () => {
  let l = advanceLedger(newLedger("k", "ein-autofill-run", 1900), "paid");
  l = failureOutcome(l, false);
  assert.equal(l.state, "credited_back");
  let delivered = advanceLedger(advanceLedger(advanceLedger(newLedger("k2", "x", 100), "paid"), "permission_granted"), "running");
  delivered = advanceLedger(delivered, "delivered");
  assert.equal(failureOutcome(delivered, true).state, "delivered");
});

test("order desk lifecycle, receipt, duplicate prevention, ops row", () => {
  const profile = { einComplete: false, proComplete: false, bankComplete: false };
  let o = createOrder(intake, "ein-autofill-run", 1900, profile, now);
  assert.equal(o.assignedDesk, "intake_agent");
  o = advanceOrder(o, "intake_review", now);
  o = advanceOrder(o, "queued", now);
  o = advanceOrder(o, "agent_working", now);
  o = advanceOrder(o, "needs_artist_review_submit", now);
  assert.equal(SEMANTIC_STATUS[o.status], "Needs your review");
  o = advanceOrder(o, "submitted", now);
  o = completeOrder(o, "IRS confirmation saved by artist", ["packet", "confirmation checklist"], now);
  assert.equal(o.status, "complete");
  assert.equal(o.ledger.state, "receipt_issued");
  const receipt = buildReceipt(o);
  assert.ok(receipt.includes(o.orderId) && receipt.includes("Nothing was submitted by Artispreneur"));
  assert.ok(!receipt.includes(intake.email));
  assert.throws(() => createOrder(intake, "ein-autofill-run", 1900, { ...profile, einComplete: true }, now), /duplicate_one_time_setup/);
  const failed = failOrder(createOrder(intake, "pro-registration-run", 2900, profile, now), "selector_drift", false, now);
  assert.equal(failed.status, "exception");
  assert.equal(opsRow(failed, now).exceptionReason, "selector_drift");
  assert.equal(applyCompletion(profile, "ein-autofill-run").nextPrompt.includes("bank"), true);
});

test("landing markers: register first, outcomes, no dash copy in new section", () => {
  const page = readFileSync(new URL("../app/(marketing)/page.tsx", import.meta.url), "utf8");
  const hero = page.slice(page.indexOf("/register-business")); assert.ok(hero.indexOf("Register your business today") < hero.indexOf("Create a free account"));
  assert.ok(page.includes("Free EIN guided setup and P.R.O. guide"));
  assert.ok(page.includes("/register-business"));
  const wizard = readFileSync(new URL("../components/register-business/RegisterWizard.tsx", import.meta.url), "utf8");
  assert.ok(wizard.includes("Guided setup") && wizard.includes("Autofill for me"));
  assert.ok(!/—|–/.test(wizard));
});

import { manifestFor, missingIntakeFields, routeIntent, SERVICE_REGISTRY } from "../lib/register-business/marketplace";
test("Artie routes intent to a service order, registry is honest", () => {
  assert.equal(routeIntent("I need an EIN")?.serviceSlug, "ein-guided-setup");
  assert.equal(routeIntent("fill the EIN form for me")?.serviceSlug, "ein-autofill-run");
  assert.equal(routeIntent("join ASCAP")?.serviceSlug, "pro-registration-run");
  assert.equal(routeIntent("make my press kit")?.serviceSlug, "create-an-epk");
  assert.equal(routeIntent("hello"), null);
  assert.ok(SERVICE_REGISTRY.every((m) => m.qaChecks.length > 0 && m.fallback.length > 0));
  assert.equal(manifestFor("ein-autofill-run")?.state, "blocked");
  assert.deepEqual(missingIntakeFields(manifestFor("ein-guided-setup")!, { entity: "LLC" }), ["business name", "address"]);
});


test("guided setup is zero data entry with official links only", () => {
  for (const guide of [EIN_GUIDE, PRO_GUIDE]) {
    assert.ok(guide.intro.length > 40 && guide.intro.length < 420, "short paragraph");
    assert.ok(guide.ready.length >= 4);
    assert.ok(guide.steps.length >= 4);
    assert.ok(guide.steps.every((s) => s.bullets.length >= 3));
    assert.ok(guide.after.length >= 3);
    const copy = JSON.stringify(guide);
    assert.ok(!/—|–/.test(copy), "no em or en dashes");
  }
  assert.equal(EIN_GUIDE.primaryLink.href, "https://www.irs.gov/EIN");
  assert.ok(EIN_GUIDE.steps.some((s) => s.bullets.some((b) => b.includes("Sole Proprietor"))));
  assert.ok(EIN_GUIDE.steps.some((s) => s.bullets.some((b) => b.includes("Started a new business"))));
  assert.ok(EIN_GUIDE.after.some((a) => a.includes("bank account")));
  assert.ok(PRO_OFFICIAL_LINKS.every((l) => l.href.startsWith("https://www.")));
  assert.ok(PRO_GUIDE.steps.some((s) => s.bullets.some((b) => b.includes("invitation only"))));
  // Guided component renders no data-entry fields, checkboxes only.
  const guided = readFileSync(new URL("../components/register-business/GuidedSetup.tsx", import.meta.url), "utf8");
  assert.ok(!/<input[^>]+type="(text|email|tel|date|password)"/.test(guided));
  assert.ok(!/<select|<textarea/.test(guided));
  assert.ok(guided.includes('target="_blank"'));
  assert.ok(guided.includes("Nothing to type here"));
  // Wizard defaults to guided, autofill is the secondary opt-in.
  const wizard = readFileSync(new URL("../components/register-business/RegisterWizard.tsx", import.meta.url), "utf8");
  assert.ok(wizard.includes('useState<"ein" | "pro" | "autofill">("ein")'));
  assert.ok(wizard.includes("Use autofill instead"));
  assert.ok(wizard.indexOf("GuidedSetup") < wizard.indexOf("Your details"));
});
