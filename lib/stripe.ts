/**
 * Stripe client (server-only, Phase 1 "Real money" build).
 *
 * There is no Stripe API key committed anywhere. Everything keys off env:
 * - STRIPE_SECRET_KEY — create the client; missing = billing disabled.
 * - STRIPE_WEBHOOK_SECRET — verify webhook signatures; missing = webhooks 400.
 *
 * getStripe() never throws at import or at call time: it returns null when
 * the secret key is missing (logging a warning once) so routes can fail
 * safe with an honest 503 "Payments not configured yet" instead of a 500.
 */
import "server-only";
import Stripe from "stripe";

/** True when STRIPE_SECRET_KEY is present (evaluated at import). */
export const STRIPE_CONFIGURED: boolean = Boolean(
  process.env.STRIPE_SECRET_KEY,
);

let warnedMissingKey = false;
let cachedClient: Stripe | null = null;

/**
 * The shared Stripe client, or null when STRIPE_SECRET_KEY is missing.
 * Safe to call from any server route/handler.
 */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    if (!warnedMissingKey) {
      warnedMissingKey = true;
      console.warn(
        "[stripe] STRIPE_SECRET_KEY is not set — billing endpoints are disabled " +
          "(checkout returns 503, webhooks return 400).",
      );
    }
    return null;
  }
  if (!cachedClient) {
    cachedClient = new Stripe(key);
  }
  return cachedClient;
}

/**
 * Webhook signing secret, or null when not configured.
 * A null secret means the webhook route must reject with 400.
 */
export function getWebhookSecret(): string | null {
  return process.env.STRIPE_WEBHOOK_SECRET ?? null;
}
