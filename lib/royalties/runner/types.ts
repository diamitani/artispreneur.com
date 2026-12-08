/**
 * Royalties portal runner: types shared by the plan builder, the runner, the
 * drivers and the API routes.
 *
 * A plan never contains a secret. Sensitive values are ValueRefs pointing at a
 * token; the runner resolves them server-side at fill time and hands the
 * plaintext straight to the browser driver.
 */

export type ProfileField =
  | "legalFirstName"
  | "legalLastName"
  | "stageName"
  | "email"
  | "phone"
  | "dateOfBirth"
  | "addressLine1"
  | "addressLine2"
  | "city"
  | "region"
  | "postalCode"
  | "country"
  | "publisherName"
  | "citizenship";

export type ArtistProfile = Partial<Record<ProfileField, string>>;

export type ValueRef =
  | { kind: "literal"; value: string }
  | { kind: "profile"; field: ProfileField }
  | { kind: "secret"; token: string; label: string };

/** How the driver finds a field: accessible label first (survives redesigns), CSS as a fallback. */
export interface Target {
  label?: string;
  css?: string;
  role?: "button" | "link" | "checkbox" | "textbox" | "combobox";
  name?: string;
}

export type PauseReason = "login" | "account_creation" | "captcha" | "payment" | "identity_check" | "review";

export type PlanStep =
  | { op: "goto"; url: string; note?: string }
  | { op: "fill"; target: Target; field: string; value: ValueRef }
  | { op: "select"; target: Target; field: string; value: ValueRef }
  | { op: "check"; target: Target; field: string }
  | { op: "click"; target: Target; note?: string }
  | { op: "wait"; target: Target }
  | { op: "screenshot"; note: string }
  | { op: "pause"; reason: PauseReason; note: string }
  | { op: "submit"; target: Target; note: string };

export interface FormFillPlan {
  version: 1;
  userId: string;
  destination: string;
  purpose: "writer_registration" | "publisher_registration" | "work_registration" | "claim" | "ein" | "llc_formation";
  title: string;
  steps: PlanStep[];
  /** What the artist reviews before confirming: field → display value (secrets masked). */
  review: { field: string; value: string }[];
  /** Template provenance: unverified templates need a recorded run before enabling. */
  template: { id: string; verified: boolean; notes: string };
}

export interface Confirmation {
  userId: string;
  planHash: string;
  confirmedAt: string;
}

export type RunStatus = "awaiting_confirmation" | "confirmed" | "running" | "paused" | "completed" | "blocked" | "failed" | "cancelled";

export interface RunScreenshot {
  step: number;
  note: string;
  /** PNG bytes, already masked by the driver. */
  png: Uint8Array;
}

export interface RunResult {
  status: Extract<RunStatus, "paused" | "completed" | "blocked" | "failed">;
  stepsDone: number;
  /** Index of the next step to run on resume. */
  nextStep: number;
  pause?: { reason: PauseReason; note: string; liveViewUrl?: string };
  error?: string;
  log: string[];
  screenshots: RunScreenshot[];
  finalUrl?: string;
}

export interface BrowserDriver {
  goto(url: string): Promise<void>;
  fill(target: Target, value: string): Promise<void>;
  select(target: Target, value: string): Promise<void>;
  check(target: Target): Promise<void>;
  click(target: Target): Promise<void>;
  wait(target: Target): Promise<void>;
  /** Must paint over every `mask` target before returning bytes. */
  screenshot(mask: Target[]): Promise<Uint8Array>;
  url(): Promise<string>;
  close(): Promise<void>;
  /**
   * Optional human-in-the-loop handoff (Cloudflare Browser Run Live View):
   * shares a live-view URL with the artist, waits until they press Done.
   */
  handoff?(instructions: string, timeoutMs: number, onLiveView: (url: string) => Promise<void>): Promise<{ outcome: "done" | "failed" | "timeout"; reason?: string }>;
}

export interface AuditEvent {
  runId: string;
  userId: string;
  event:
    | "planned"
    | "confirmed"
    | "run_started"
    | "step"
    | "secret_resolved"
    | "paused"
    | "handoff_started"
    | "handoff_done"
    | "submit_blocked"
    | "submitted"
    | "completed"
    | "failed";
  detail?: Record<string, unknown>;
}

export interface AuditSink {
  record(e: AuditEvent): Promise<void>;
}
