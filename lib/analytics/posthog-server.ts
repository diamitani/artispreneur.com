/**
 * Server-side PostHog client for backend event tracking.
 *
 * Use for events that happen outside the browser: webhook completions,
 * subscription changes, agent executions, email sends.
 *
 * Active only when NEXT_PUBLIC_POSTHOG_KEY is set.
 */
import "server-only";
import { PostHog } from "posthog-node";

let _client: PostHog | null = null;

function getClient(): PostHog | null {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return null;
  if (!_client) {
    _client = new PostHog(key, {
      host:
        process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
      // Flush events before serverless function terminates
      flushAt: 1,
      flushInterval: 0,
    });
  }
  return _client;
}

/**
 * Track a server-side event.
 *
 * @param userId - The user's Supabase auth ID
 * @param event  - snake_case event name
 * @param properties - Event metadata (never PII beyond email)
 */
export function trackServerEvent(
  userId: string,
  event: string,
  properties?: Record<string, unknown>,
) {
  const client = getClient();
  if (!client) return;
  client.capture({
    distinctId: userId,
    event,
    properties: {
      ...properties,
      $lib: "posthog-node",
      source: "server",
    },
  });
}

/**
 * Flush pending events. Call at the end of serverless functions
 * (API routes, webhooks) to ensure events are sent before shutdown.
 */
export async function flushAnalytics(): Promise<void> {
  const client = getClient();
  if (!client) return;
  await client.flush();
}

/**
 * Track a server event and flush immediately, never throwing.
 * Use in request paths where analytics must be best-effort.
 */
export async function trackAndFlush(
  userId: string,
  event: string,
  properties?: Record<string, unknown>,
): Promise<void> {
  try {
    trackServerEvent(userId, event, properties);
    await flushAnalytics();
  } catch {
    // Analytics is best-effort; never break the request path.
  }
  }
