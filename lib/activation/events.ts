/**
 * WS3 retention measurement: event types + client emitter for the existing
 * POST /api/events path (migration 032, public.agent_events).
 *
 * The endpoint fails open with 202 {stored:false} until migration 032 is
 * applied in production, so emitting is always safe and never blocks UI.
 * Meta is flat, short and PII-free: the server strips PII-shaped keys and
 * email-shaped values, and sanitizeEventMeta applies the same rules here
 * so nothing sensitive ever leaves the browser.
 *
 * Pure helpers (constants, payload shape, meta cleaning) are unit-tested in
 * tests/ws3-payment-triggers.test.ts. No server imports: client-safe.
 */

export const ACTIVATION_EVENT_TYPES = [
  "activation",
  "cap_hit",
  "audit_started",
  "audit_completed",
  "release_set",
] as const;

export type ActivationEventType = (typeof ACTIVATION_EVENT_TYPES)[number];

/**
 * The chat cap already had a server-whitelisted type ("chat_cap_reached",
 * app/api/events/route.ts) but nothing ever emitted it. WS3 emits the
 * sprint-named "cap_hit" from the activation panel when the free counter
 * reaches zero; the older alias stays whitelisted server-side.
 */
export const CAP_HIT_EVENT: ActivationEventType = "cap_hit";

export function isActivationEventType(v: unknown): v is ActivationEventType {
  return typeof v === "string" && (ACTIVATION_EVENT_TYPES as readonly string[]).includes(v);
}

const PII_KEY = /email|ssn|password|token|key|phone|address/i;
const EMAIL_VALUE = /[^\s@]+@[^\s@]+\.[^\s@]+/;

export type EventMeta = Record<string, string | number | boolean>;

/** Mirror of the server-side cleaning in app/api/events/route.ts. */
export function sanitizeEventMeta(raw: unknown): EventMeta {
  const out: EventMeta = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>).slice(0, 10)) {
    if (PII_KEY.test(k)) continue;
    if (typeof v === "string") {
      if (EMAIL_VALUE.test(v)) continue;
      out[k.slice(0, 40)] = v.slice(0, 120);
    } else if (typeof v === "number" || typeof v === "boolean") {
      out[k.slice(0, 40)] = v;
    }
  }
  return out;
}

export interface EventPayload {
  type: ActivationEventType;
  page: string;
  anonId: string | null;
  meta: EventMeta;
}

export function buildEventPayload(
  type: ActivationEventType,
  opts: { page?: string; anonId?: string | null; meta?: unknown } = {},
): EventPayload {
  return {
    type,
    page: (opts.page ?? "").slice(0, 200),
    anonId: opts.anonId ? opts.anonId.slice(0, 64) : null,
    meta: sanitizeEventMeta(opts.meta),
  };
}

const ANON_KEY = "ap-anon-id"; // same key AgentNudges uses, so ids line up

function anonId(): string {
  try {
    let id = localStorage.getItem(ANON_KEY);
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(ANON_KEY, id);
    }
    return id;
  } catch {
    return "unknown";
  }
}

/** Fire-and-forget emit through the existing events client path. Never throws. */
export function emitActivationEvent(type: ActivationEventType, meta: EventMeta = {}): void {
  try {
    if (typeof fetch !== "function") return;
    const payload = buildEventPayload(type, {
      page: typeof window !== "undefined" ? window.location.pathname : "",
      anonId: anonId(),
      meta,
    });
    void fetch("/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* analytics never breaks the page */
  }
}

/** Emit at most once per calendar day per event type (localStorage flag). */
export function emitActivationEventOncePerDay(type: ActivationEventType, meta: EventMeta = {}): boolean {
  try {
    const flag = `ap-event-${type}`;
    const today = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem(flag) === today) return false;
    localStorage.setItem(flag, today);
  } catch {
    /* private mode: fall through and emit */
  }
  emitActivationEvent(type, meta);
  return true;
}
