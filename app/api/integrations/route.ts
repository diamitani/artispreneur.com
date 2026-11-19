import { preferredAccountsByToolkit } from "@/lib/integrations/connection-status";
import { NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import {
  CURATED_TOOLKITS,
  isConfigured,
  listConnectedAccounts,
} from "@/lib/composio";

/**
 * GET /api/integrations — the current user's integration state.
 *
 * Returns `{ configured, toolkits, connected_accounts }` where `toolkits` is
 * the curated artist-relevant list annotated with each toolkit's connection
 * state. Honest degraded mode: 503 with `configured: false` when
 * COMPOSIO_API_KEY is absent (the dashboard renders the not-set-up state).
 */
export async function GET() {
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required. Sign in to manage integrations." },
      { status: 401 },
    );
  }
  const rate = await checkEndpointRateLimit(user.id, "integrations");
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit exceeded (${rate.window} window). Try again in ${rate.retryAfterSeconds}s.`,
      },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  if (!isConfigured()) {
    return NextResponse.json(
      { configured: false, error: "Integrations aren't set up yet." },
      { status: 503 },
    );
  }

  const result = await listConnectedAccounts(user.id);
  if (!result.configured || result.error) {
    return NextResponse.json({configured: result.configured, error: "App connection status could not be checked. Please try again."}, {status: 502});
  }
  const accounts = result.accounts;
  const bySlug = preferredAccountsByToolkit(accounts);

  const toolkits = CURATED_TOOLKITS.map((t) => {
    const account = bySlug.get(t.slug) ?? null;
    return {
      ...t,
      connected: account !== null,
      accountId: account?.id ?? null,
      status: account?.status ?? null,
      account: account
        ? {
            id: account.id,
            status: account.status,
            alias: account.alias,
          }
        : null,
    };
  });

  return NextResponse.json({
    configured: true,
    toolkits,
    connected_accounts: accounts,
  });
}
