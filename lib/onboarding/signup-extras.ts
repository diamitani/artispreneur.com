/**
 * Signup extras: the answers the dark /signup onboarding collects that do not
 * fit the intake wizard's ordered slots (lib/intake-checklist.ts WIZARD_FIELDS).
 *
 * - priorityAreas / artistType go to profiles.intake (lib/intake.ts).
 * - identity (legal name, stage name, email, city) goes to the business
 *   identity that pre-fills contracts (/api/vault/identity).
 *
 * When the Supabase project requires email confirmation there is no session at
 * signup time, so these wait on this device (like the wizard's own answers do)
 * and /intake flushes them once the artist is signed in. Empty values never
 * overwrite something the account already holds.
 *
 * Browser-only helpers; every storage call is guarded (private mode).
 */

export const SIGNUP_EXTRAS_KEY = "artispreneur.signup.extras.v1";

export interface SignupIdentity {
  legalName: string;
  stageName: string;
  email: string;
  city: string;
}

export interface SignupExtras {
  priorityAreas: string;
  artistType: string;
  identity: SignupIdentity;
}

export function writeSignupExtras(extras: SignupExtras): void {
  try {
    window.localStorage.setItem(SIGNUP_EXTRAS_KEY, JSON.stringify(extras));
  } catch {
    /* private mode: the same-tab save still runs */
  }
}

export function readSignupExtras(): SignupExtras | null {
  try {
    const raw = window.localStorage.getItem(SIGNUP_EXTRAS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== "object") return null;
    const o = parsed as Record<string, unknown>;
    const id = (o.identity && typeof o.identity === "object" ? o.identity : {}) as Record<string, unknown>;
    const s = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 200) : "");
    return {
      priorityAreas: s(o.priorityAreas),
      artistType: s(o.artistType),
      identity: { legalName: s(id.legalName), stageName: s(id.stageName), email: s(id.email), city: s(id.city) },
    };
  } catch {
    return null;
  }
}

export function clearSignupExtras(): void {
  try {
    window.localStorage.removeItem(SIGNUP_EXTRAS_KEY);
  } catch {
    /* ignore */
  }
}

/** Intake fields from the extras, for merging into an /api/intake body. Only non-empty values. */
export function intakeFieldsFromExtras(extras: SignupExtras | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (extras?.priorityAreas) out.priorityAreas = extras.priorityAreas;
  if (extras?.artistType) out.artistType = extras.artistType;
  return out;
}

/**
 * Fill empty business-identity fields (the details that pre-fill contracts)
 * from what the artist typed at signup. Never overwrites a saved value.
 * Returns true when there was nothing to do or the save succeeded.
 */
export async function saveSignupIdentity(identity: SignupIdentity | undefined): Promise<boolean> {
  if (!identity) return true;
  const fresh = Object.entries(identity).filter(([, v]) => Boolean(v));
  if (fresh.length === 0) return true;
  try {
    const res = await fetch("/api/vault/identity", { cache: "no-store" });
    if (!res.ok) return false;
    const body = (await res.json().catch(() => ({}))) as { identity?: Record<string, unknown> | null };
    const current: Record<string, string> = {};
    for (const [k, v] of Object.entries(body.identity ?? {})) {
      if (typeof v === "string") current[k] = v;
    }
    let changed = false;
    for (const [k, v] of fresh) {
      if (!current[k]?.trim()) {
        current[k] = v;
        changed = true;
      }
    }
    if (!changed) return true;
    const put = await fetch("/api/vault/identity", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(current),
    });
    return put.ok;
  } catch {
    return false;
  }
}
