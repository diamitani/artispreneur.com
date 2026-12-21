/**
 * Register-your-business intake: canonical data, permissions, state machine.
 *
 * One intake feeds three surfaces: the EIN guided setup (artist drives the
 * official IRS site with exact answers beside them), the Playwright autofill
 * (existing portal runner in lib/royalties/runner), and the printable packet.
 * If automation fails, the same intake drops into guided mode with no loss.
 *
 * Privacy: this module never accepts an SSN, ITIN, full tax ID, bank account
 * or password. Sensitive-looking values are rejected at validation, before
 * storage or browser launch. The artist types those only in the official
 * site session during takeover.
 */

export type RegistrationPath = "ein" | "pro";
export type EinMode = "guided" | "autofill";
export type ProChoice = "ascap" | "bmi" | "sesac" | "socan" | "undecided";

export interface RegisterIntake {
  path: RegistrationPath;
  mode: EinMode;
  // Shared identity and contact basics (no secrets, ever).
  legalFirstName: string;
  legalLastName: string;
  stageName: string;
  email: string;
  phone: string;
  addressLine1: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  // EIN path.
  entityType: string;
  businessName: string;
  formationState: string;
  formationComplete: string; // yes | no | not_required | unsure
  existingEin: string; // yes | no | unsure
  reason: string;
  activity: string;
  employeesExpected: string; // yes | no | unsure
  startDate: string;
  // P.R.O. path.
  proRole: string; // writer | publisher | both
  proChoice: ProChoice;
  existingMembership: string; // yes | no | unsure
  catalogReady: string; // released | unreleased | none
  publisherName: string;
}

export const EMPTY_INTAKE: RegisterIntake = {
  path: "ein", mode: "guided",
  legalFirstName: "", legalLastName: "", stageName: "", email: "", phone: "",
  addressLine1: "", city: "", region: "", postalCode: "", country: "United States",
  entityType: "", businessName: "", formationState: "", formationComplete: "",
  existingEin: "", reason: "", activity: "", employeesExpected: "", startDate: "",
  proRole: "", proChoice: "undecided", existingMembership: "", catalogReady: "", publisherName: "",
};

/** Separate, revocable permission scopes. Autofill needs its own yes. */
export type PermissionScope = "store_intake" | "autofill_official_site" | "launch_browser_automation" | "save_outcome_documents";
export const PERMISSION_SCOPES: { id: PermissionScope; label: string; detail: string; requiredFor: string }[] = [
  { id: "store_intake", label: "Store my intake answers", detail: "Save the answers in this wizard so you can resume and so the packet can be generated. No SSN, tax ID, bank or password is ever stored here.", requiredFor: "Resume and packet" },
  { id: "autofill_official_site", label: "Use my answers to fill the official form", detail: "Type the non-sensitive answers into the official IRS or P.R.O. form for you. You review every field before anything is submitted.", requiredFor: "Autofill mode" },
  { id: "launch_browser_automation", label: "Launch the browser automation", detail: "Open the official site in a secure cloud browser session you can watch and take over at any point.", requiredFor: "Autofill mode" },
  { id: "save_outcome_documents", label: "Save my outcome and documents", detail: "Save the confirmation details and documents you choose to keep in your workspace after you submit.", requiredFor: "Workspace record" },
];
export type Permissions = Record<PermissionScope, boolean>;
export const NO_PERMISSIONS: Permissions = { store_intake: false, autofill_official_site: false, launch_browser_automation: false, save_outcome_documents: false };

export interface PermissionGrant {
  scopes: Permissions;
  grantedAt: string;
  expiresAt: string;
  revokedAt: string | null;
}
export function grantPermissions(scopes: Permissions, now: Date, ttlHours = 24): PermissionGrant {
  return { scopes, grantedAt: now.toISOString(), expiresAt: new Date(now.getTime() + ttlHours * 3600_000).toISOString(), revokedAt: null };
}
export function permissionActive(g: PermissionGrant | null, scope: PermissionScope, now: Date): boolean {
  return Boolean(g && !g.revokedAt && g.scopes[scope] && new Date(g.expiresAt).getTime() > now.getTime());
}
export function revokePermissions(g: PermissionGrant, now: Date): PermissionGrant {
  return { ...g, revokedAt: now.toISOString() };
}

/** Deterministic status workflow. No transition skips artist review. */
export type WorkflowStatus =
  | "intake" | "permission" | "ready" | "automation_filling" | "needs_artist_review"
  | "submitted_by_artist" | "confirmation_capture" | "workspace_update" | "guided_fallback" | "failed_recoverable";
const TRANSITIONS: Record<WorkflowStatus, WorkflowStatus[]> = {
  intake: ["permission"],
  permission: ["ready", "intake"],
  ready: ["automation_filling", "guided_fallback", "intake"],
  automation_filling: ["needs_artist_review", "guided_fallback", "failed_recoverable"],
  needs_artist_review: ["submitted_by_artist", "guided_fallback"],
  submitted_by_artist: ["confirmation_capture"],
  confirmation_capture: ["workspace_update"],
  workspace_update: [],
  guided_fallback: ["needs_artist_review", "ready"],
  failed_recoverable: ["ready", "guided_fallback"],
};
export function canTransition(from: WorkflowStatus, to: WorkflowStatus): boolean {
  return TRANSITIONS[from].includes(to);
}
export function transition(from: WorkflowStatus, to: WorkflowStatus): WorkflowStatus {
  if (!canTransition(from, to)) throw new Error(`invalid_transition:${from}->${to}`);
  return to;
}

/** Error taxonomy: every failure carries a plain recovery action. */
export type AutomationErrorKind = "selector_drift" | "timeout" | "session_expiry" | "captcha_pause" | "validation_error" | "network_loss" | "destination_unavailable";
export const ERROR_RECOVERY: Record<AutomationErrorKind, { retryable: boolean; action: string }> = {
  selector_drift: { retryable: false, action: "The official form changed. Switch to guided setup with your packet, no answers lost." },
  timeout: { retryable: true, action: "The official site was slow. Retry the safe steps or switch to guided setup." },
  session_expiry: { retryable: false, action: "The official session expired. Restart the official session from your saved packet." },
  captcha_pause: { retryable: false, action: "The official site asked for a human check. Take over the browser and complete it yourself." },
  validation_error: { retryable: false, action: "One answer needs fixing before launch. The field is marked in the wizard." },
  network_loss: { retryable: true, action: "Connection dropped. Your intake is saved. Retry when you are back online." },
  destination_unavailable: { retryable: true, action: "The official site is unavailable right now. Use the printable packet or try again later." },
};
/** Only safe, idempotent steps retry with backoff. Submit never retries. */
export function retryDelayMs(attempt: number, kind: AutomationErrorKind): number | null {
  if (!ERROR_RECOVERY[kind].retryable || attempt >= 3) return null;
  return 1000 * 2 ** attempt;
}

const SSN_LIKE = /\b\d{3}[- ]?\d{2}[- ]?\d{4}\b/;
const EIN_LIKE = /\b\d{2}-\d{7}\b/;
const CARD_LIKE = /\b(?:\d[ -]?){13,19}\b/;
export function containsSecret(value: string): boolean {
  return SSN_LIKE.test(value) || EIN_LIKE.test(value) || CARD_LIKE.test(value);
}

export interface FieldError { field: keyof RegisterIntake; message: string }
const required = (i: RegisterIntake, fields: (keyof RegisterIntake)[], errors: FieldError[]) => {
  for (const f of fields) if (!String(i[f]).trim()) errors.push({ field: f, message: "Required before launch." });
};

/** Field-level validation before any browser launch. */
export function validateIntake(i: RegisterIntake): FieldError[] {
  const errors: FieldError[] = [];
  (Object.keys(i) as (keyof RegisterIntake)[]).forEach((f) => {
    if (typeof i[f] === "string" && containsSecret(i[f] as string)) {
      errors.push({ field: f, message: "Never enter an SSN, tax ID, bank or card number here. You type those only on the official site." });
    }
  });
  required(i, ["legalFirstName", "legalLastName", "email", "addressLine1", "city", "region", "postalCode", "country"], errors);
  if (i.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(i.email)) errors.push({ field: "email", message: "Enter a valid email." });
  if (i.path === "ein") {
    required(i, ["entityType", "businessName", "formationState", "formationComplete", "existingEin", "reason", "activity"], errors);
    if (i.existingEin === "yes") errors.push({ field: "existingEin", message: "This entity may already have an EIN. Do not file a duplicate. Confirm first." });
  } else {
    required(i, ["proRole", "existingMembership", "catalogReady"], errors);
    if ((i.proRole === "publisher" || i.proRole === "both") && !i.publisherName.trim()) {
      errors.push({ field: "publisherName", message: "Publisher registration needs the publisher name." });
    }
  }
  return errors;
}

export function autofillReady(i: RegisterIntake, g: PermissionGrant | null, now: Date): { ready: boolean; blockers: string[] } {
  const blockers = validateIntake(i).map((e) => `${e.field}: ${e.message}`);
  if (!permissionActive(g, "autofill_official_site", now)) blockers.push("Permission to fill the official form is not granted or has expired.");
  if (!permissionActive(g, "launch_browser_automation", now)) blockers.push("Permission to launch browser automation is not granted or has expired.");
  return { ready: blockers.length === 0, blockers };
}

/** Map canonical intake to the existing portal-runner profile. No secrets. */
export function toArtistProfile(i: RegisterIntake) {
  return {
    legalFirstName: i.legalFirstName, legalLastName: i.legalLastName, stageName: i.stageName,
    email: i.email, phone: i.phone, addressLine1: i.addressLine1, city: i.city,
    region: i.region, postalCode: i.postalCode, country: i.country, publisherName: i.publisherName,
  };
}
export function destinationFor(i: RegisterIntake): { destination: string; purpose: string } {
  if (i.path === "ein") return { destination: "irs-ein", purpose: "ein" };
  const destination = i.proChoice === "ascap" ? "ascap" : i.proChoice === "sesac" ? "sesac" : "bmi";
  return { destination, purpose: i.proRole === "publisher" ? "publisher_registration" : "writer_registration" };
}

/** Guided EIN setup: exact answer per IRS screen, in order, copy-ready. */
export interface GuidedStep { screen: string; instruction: string; answer: string; checkpoint: string }
export function einGuidedSteps(i: RegisterIntake): GuidedStep[] {
  return [
    { screen: "Before you start", instruction: "Register a newly created legal entity with your state before applying, if that applies to your entity. Have every answer ready: the IRS session ends after 15 minutes idle.", answer: `Entity: ${i.entityType || "(confirm)"} in ${i.formationState || "(state)"}. Formation: ${i.formationComplete || "(confirm)"}.`, checkpoint: "State formation confirmed." },
    { screen: "Type of entity", instruction: "Select the legal entity type that matches your formation records.", answer: i.entityType, checkpoint: "Entity type matches your records." },
    { screen: "Reason for applying", instruction: "Select the reason that matches why you need the EIN.", answer: i.reason, checkpoint: "Reason selected." },
    { screen: "Business name and address", instruction: "Enter the legal name and principal address exactly as formed.", answer: `${i.businessName}, ${i.addressLine1}, ${i.city}, ${i.region} ${i.postalCode}, ${i.country}`, checkpoint: "Name and address match formation records." },
    { screen: "Responsible party", instruction: "You type your own SSN or ITIN on the IRS site only. Artispreneur never sees, types or stores it.", answer: `${i.legalFirstName} ${i.legalLastName} (SSN or ITIN entered by you on the IRS site)`, checkpoint: "Responsible party entered by you." },
    { screen: "Business activity and employees", instruction: "Describe the principal activity and answer the employee questions truthfully.", answer: `Activity: ${i.activity}. Employees expected: ${i.employeesExpected || "(confirm)"}. Start date: ${i.startDate || "(confirm)"}.`, checkpoint: "Activity and employee answers reviewed." },
    { screen: "Review and submit", instruction: "Review every answer on the IRS summary screen. You tap submit yourself. Nothing is filed until you do.", answer: "Review, then submit on the IRS site.", checkpoint: "Submitted by you. Save the confirmation letter." },
  ];
}

export function proGuidance(choice: ProChoice): string {
  switch (choice) {
    case "ascap": return "ASCAP: writers can join online. Confirm current terms and fees on ascap.com before you submit.";
    case "bmi": return "BMI: writers join free, publisher affiliation has a one-time fee. Confirm current fees on bmi.com.";
    case "sesac": return "SESAC affiliation is by invitation. The wizard prepares an inquiry packet, not an application.";
    case "socan": return "SOCAN serves Canada. Confirm eligibility and current terms on socan.com. Live autofill for SOCAN is not enabled.";
    default: return "Pick one P.R.O. You generally affiliate as a writer with one society at a time. Compare ASCAP and BMI terms, then choose.";
  }
}

/** Printable packet. Works offline. Contains no secrets by construction. */
export function buildPacket(i: RegisterIntake, g: PermissionGrant | null): string {
  const lines = [
    `# Register your business packet (${i.path === "ein" ? "EIN" : "P.R.O."})`,
    "",
    "Prepared by Artispreneur from your answers. Nothing has been filed or submitted.",
    "You review and submit on the official site yourself.",
    "",
    `Name: ${i.legalFirstName} ${i.legalLastName}${i.stageName ? ` (${i.stageName})` : ""}`,
    `Email: ${i.email}`, `Phone: ${i.phone || "(not provided)"}`,
    `Address: ${i.addressLine1}, ${i.city}, ${i.region} ${i.postalCode}, ${i.country}`,
  ];
  if (i.path === "ein") {
    lines.push("", `Entity type: ${i.entityType}`, `Business name: ${i.businessName}`,
      `Formation state: ${i.formationState}`, `Formation complete: ${i.formationComplete}`,
      `Existing EIN: ${i.existingEin}`, `Reason: ${i.reason}`, `Activity: ${i.activity}`,
      `Employees expected: ${i.employeesExpected || "(confirm)"}`, `Start date: ${i.startDate || "(confirm)"}`,
      "", "## Guided IRS screens", ...einGuidedSteps(i).map((s, n) => `${n + 1}. ${s.screen}: ${s.answer}`));
  } else {
    lines.push("", `Role: ${i.proRole}`, `P.R.O.: ${i.proChoice}`, `Existing membership: ${i.existingMembership}`,
      `Catalog readiness: ${i.catalogReady}`, `Publisher name: ${i.publisherName || "(not applicable)"}`,
      "", proGuidance(i.proChoice));
  }
  lines.push("", "## Permissions",
    g ? `Granted ${g.grantedAt}, expires ${g.expiresAt}${g.revokedAt ? `, revoked ${g.revokedAt}` : ""}. Scopes: ${PERMISSION_SCOPES.filter((s) => g.scopes[s.id]).map((s) => s.id).join(", ") || "none"}.` : "No permissions granted yet.",
    "", "## Next steps", "1. EIN, then business bank account, then P.R.O., then catalogue registration.",
    "2. Save every confirmation letter in your workspace.", "3. Never share your SSN, tax ID or bank login in chat or email.");
  return lines.join("\n");
}

/** Idempotency key: same intake and destination, same key, no duplicate run. */
export function idempotencyKey(i: RegisterIntake): string {
  const raw = [i.path, destinationFor(i).destination, i.email.toLowerCase(), i.businessName.toLowerCase(), i.legalLastName.toLowerCase()].join("|");
  let h = 0;
  for (let n = 0; n < raw.length; n++) h = (h * 31 + raw.charCodeAt(n)) >>> 0;
  return `reg_${h.toString(16).padStart(8, "0")}`;
}
