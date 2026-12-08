/**
 * Plan builder + plan hash. Templates describe each portal's flow with
 * label-based targets and explicit pauses for login, CAPTCHA, identity checks
 * and payment (the runner never types card numbers; the artist takes over).
 *
 * Templates are marked unverified until someone records a successful run
 * against the live portal: portals change, and nothing submits on a guess.
 */
import { createHash } from "node:crypto";
import { destination } from "../destinations";
import { llcState, llcFeeLabel } from "../../llc/states";
import { maskTaxId, type TaxIdKind } from "../../secure/tax-id";
import type { ArtistProfile, FormFillPlan, PlanStep, ProfileField, Target, ValueRef } from "./types";

export interface PlanInput {
  userId: string;
  destination: string;
  purpose: FormFillPlan["purpose"];
  profile: ArtistProfile;
  taxId?: { token: string; kind: TaxIdKind; last4: string };
  /** Work registration / claims: catalog facts (never guessed). */
  /** LLC formation: the state, the proposed name and the registered agent the artist chose. */
  llc?: { state: string; name: string; registeredAgent?: string };
  work?: { title: string; isrc?: string; iswc?: string; writers: { name: string; share: number; ipi?: string; pro?: string }[] };
}

const P = (field: ProfileField): ValueRef => ({ kind: "profile", field });
const L = (label: string): Target => ({ label });

const PROFILE_LABELS: Record<ProfileField, string> = {
  legalFirstName: "Legal first name",
  legalLastName: "Legal last name",
  stageName: "Stage / pen name",
  email: "Email",
  phone: "Phone",
  dateOfBirth: "Date of birth",
  addressLine1: "Address",
  addressLine2: "Address line 2",
  city: "City",
  region: "State",
  postalCode: "ZIP",
  country: "Country",
  publisherName: "Publisher name",
  citizenship: "Citizenship",
};

function profileFills(fields: ProfileField[], labels: Partial<Record<ProfileField, string>> = {}): PlanStep[] {
  return fields.map((f) => ({ op: "fill", target: L(labels[f] ?? PROFILE_LABELS[f]), field: PROFILE_LABELS[f], value: P(f) }));
}

function taxStep(input: PlanInput, label: string): PlanStep[] {
  if (!input.taxId) return [];
  return [{ op: "fill", target: L(label), field: input.taxId.kind.toUpperCase(), value: { kind: "secret", token: input.taxId.token, label: input.taxId.kind.toUpperCase() } }];
}

const WRITER_FIELDS: ProfileField[] = ["legalFirstName", "legalLastName", "dateOfBirth", "email", "phone", "addressLine1", "city", "region", "postalCode", "country", "citizenship"];

export function buildPlan(input: PlanInput): FormFillPlan {
  const d = destination(input.destination);
  if (!d) throw new Error("unknown_destination");
  if (d.inviteOnly) throw new Error("invite_only_destination");
  if (d.needsTaxId && !input.taxId && input.purpose !== "work_registration" && input.purpose !== "claim") throw new Error("tax_id_required");

  let startUrl = d.signupUrl;
  let titleOverride: string | undefined;
  if (input.purpose === "llc_formation") {
    if (d.id !== "state-sos") throw new Error("llc_needs_state_destination");
    const st = input.llc ? llcState(input.llc.state) : undefined;
    if (!st) throw new Error("llc_state_required");
    if (!input.llc?.name.trim()) throw new Error("llc_name_required");
    startUrl = st.portalUrl;
    titleOverride = `${st.name} LLC filing (${st.agency}) - state fee ${llcFeeLabel(st)}`;
  }
  const steps: PlanStep[] = [{ op: "goto", url: startUrl }];
  let templateId = `${d.id}:${input.purpose}`;
  const notes = "Label-based template; needs one recorded run on the live portal before it is enabled.";

  if (input.purpose === "writer_registration" || input.purpose === "publisher_registration") {
    steps.push({ op: "pause", reason: "account_creation", note: `Create or sign in to your ${d.name} account in the live browser. Your password is never stored.` });
    steps.push(...profileFills(WRITER_FIELDS));
    if (input.profile.stageName) steps.push(...profileFills(["stageName"], { stageName: "Pseudonym" }));
    if (input.purpose === "publisher_registration") steps.push(...profileFills(["publisherName"]));
    steps.push(...taxStep(input, input.taxId?.kind === "ein" ? "Employer Identification Number" : "Social Security Number"));
    steps.push({ op: "screenshot", note: "Filled application (sensitive fields masked)" });
    steps.push({ op: "pause", reason: "identity_check", note: "If the portal asks for an ID check or e-signature, complete it yourself." });
    steps.push({ op: "pause", reason: "payment", note: "If there's a fee, enter payment yourself. Artispreneur never types card numbers." });
    steps.push({ op: "submit", target: { role: "button", name: "Submit" }, note: "Submit application" });
    steps.push({ op: "screenshot", note: "Confirmation page" });
  } else if (input.purpose === "work_registration") {
    if (!input.work?.title || !input.work.writers.length) throw new Error("work_details_required");
    const total = input.work.writers.reduce((t, w) => t + w.share, 0);
    if (Math.abs(total - 100) > 0.01) throw new Error("splits_must_total_100");
    steps.push({ op: "pause", reason: "login", note: `Sign in to ${d.name} in the live browser.` });
    steps.push({ op: "fill", target: L("Work title"), field: "Work title", value: { kind: "literal", value: input.work.title } });
    if (input.work.isrc) steps.push({ op: "fill", target: L("ISRC"), field: "ISRC", value: { kind: "literal", value: input.work.isrc } });
    if (input.work.iswc) steps.push({ op: "fill", target: L("ISWC"), field: "ISWC", value: { kind: "literal", value: input.work.iswc } });
    input.work.writers.forEach((w, n) => {
      steps.push({ op: "fill", target: { css: `[data-writer-index="${n}"] input[name*="name" i]`, label: n === 0 ? "Writer name" : undefined }, field: `Writer ${n + 1}`, value: { kind: "literal", value: w.name } });
      steps.push({ op: "fill", target: { css: `[data-writer-index="${n}"] input[name*="share" i]`, label: n === 0 ? "Share" : undefined }, field: `Writer ${n + 1} share %`, value: { kind: "literal", value: String(w.share) } });
      if (w.ipi) steps.push({ op: "fill", target: { css: `[data-writer-index="${n}"] input[name*="ipi" i]`, label: n === 0 ? "IPI" : undefined }, field: `Writer ${n + 1} IPI`, value: { kind: "literal", value: w.ipi } });
    });
    steps.push({ op: "screenshot", note: "Work registration form" });
    steps.push({ op: "submit", target: { role: "button", name: "Submit" }, note: "Register work" });
    templateId = `${d.id}:work_registration`;
  } else if (input.purpose === "claim") {
    if (!input.work?.title) throw new Error("work_details_required");
    steps.push({ op: "pause", reason: "login", note: `Sign in to ${d.name} in the live browser.` });
    steps.push({ op: "fill", target: L("Search"), field: "Song title", value: { kind: "literal", value: input.work.title } });
    if (input.work.isrc) steps.push({ op: "fill", target: L("ISRC"), field: "ISRC", value: { kind: "literal", value: input.work.isrc } });
    steps.push({ op: "pause", reason: "review", note: "Pick the matching recording/work in the results; the agent never guesses a match." });
    steps.push({ op: "screenshot", note: "Claim form" });
    steps.push({ op: "submit", target: { role: "button", name: "Submit" }, note: "Submit claim" });
  } else if (input.purpose === "ein") {
    steps.push({ op: "pause", reason: "review", note: "Start the IRS EIN assistant; answer the entity questions with the agent's answer sheet." });
    steps.push(...profileFills(["legalFirstName", "legalLastName"], { legalFirstName: "First name", legalLastName: "Last name" }));
    // IRS rule: the responsible party applies for themselves; a third party needs a signed SS-4 and
    // authorization on file. So the runner never types the SSN/ITIN: the artist enters it in the live browser.
    steps.push({ op: "pause", reason: "identity_check", note: "Enter your own SSN or ITIN in the IRS form yourself, then press Done. Do this in one sitting: the IRS ends the session after 15 minutes idle. The online tool runs Mon-Fri 6am-1am ET, Sat 6am-9pm ET, Sun 6pm-midnight ET." });
    steps.push({ op: "screenshot", note: "Responsible party (nothing typed by the runner)" });
    steps.push({ op: "submit", target: { role: "button", name: "Submit" }, note: "Submit EIN application" });
  }

  if (input.purpose === "llc_formation" && input.llc) {
    const st = llcState(input.llc.state)!;
    steps.push({ op: "pause", reason: "login", note: `Sign in or create your ${st.agency} filing account in the live browser. Your password is never stored.` });
    steps.push({ op: "pause", reason: "review", note: `Check the LLC name is available on the ${st.name} site and start the LLC formation filing. ${st.note}`.trim() });
    steps.push({ op: "fill", target: L("LLC name"), field: "LLC name", value: { kind: "literal", value: input.llc.name } });
    if (input.llc.registeredAgent) steps.push({ op: "fill", target: L("Registered agent"), field: "Registered agent", value: { kind: "literal", value: input.llc.registeredAgent } });
    steps.push(...profileFills(["legalFirstName", "legalLastName", "email", "phone", "addressLine1", "city", "region", "postalCode"], { legalFirstName: "First name", legalLastName: "Last name" }));
    steps.push({ op: "screenshot", note: "Filled formation form" });
    steps.push({ op: "pause", reason: "review", note: `Review everything on the ${st.name} site. State fee: ${llcFeeLabel(st)}${st.feeNote ? ` (${st.feeNote})` : ""}.` });
    steps.push({ op: "pause", reason: "payment", note: "Pay the state fee yourself. Artispreneur never types card numbers or pays for you." });
    steps.push({ op: "submit", target: { role: "button", name: "Submit" }, note: "Submit the LLC filing" });
    steps.push({ op: "screenshot", note: "Confirmation page" });
    templateId = `state-sos:${st.code}:llc_formation`;
  }

  const review = steps.flatMap((s) => {
    if (s.op !== "fill" && s.op !== "select") return [];
    if (s.value.kind === "secret") return [{ field: s.field, value: input.taxId ? maskTaxId(input.taxId.kind, input.taxId.last4) : "•••" }];
    if (s.value.kind === "profile") return [{ field: s.field, value: input.profile[s.value.field] ?? "(missing)" }];
    return [{ field: s.field, value: s.value.value }];
  });

  return {
    version: 1,
    userId: input.userId,
    destination: d.id,
    purpose: input.purpose,
    title: titleOverride ?? `${d.name} — ${input.purpose.replace(/_/g, " ")}`,
    steps,
    review,
    template: { id: templateId, verified: false, notes },
  };
}

/** Canonical JSON (sorted keys) so the same plan always hashes the same. */
function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (v && typeof v === "object") {
    return `{${Object.keys(v as Record<string, unknown>).sort().map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(",")}}`;
  }
  return JSON.stringify(v);
}

/** SHA-256 of the plan + the profile values it will type. Any change → new hash → re-confirm. */
export function planHash(plan: FormFillPlan, profile: ArtistProfile): string {
  return createHash("sha256").update(canonical({ plan, profile })).digest("hex");
}

export function missingProfileFields(plan: FormFillPlan, profile: ArtistProfile): string[] {
  const missing = new Set<string>();
  for (const s of plan.steps) {
    if ((s.op === "fill" || s.op === "select") && s.value.kind === "profile" && !profile[s.value.field]?.trim()) {
      if (s.value.field !== "addressLine2" && s.value.field !== "stageName") missing.add(s.field);
    }
  }
  return Array.from(missing);
}
