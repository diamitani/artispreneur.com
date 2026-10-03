import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import {
  disconnectAccount,
  isConfigured,
  listConnectedAccounts,
} from "@/lib/composio";

/**
 * DELETE /api/integrations/[accountId] — remove a connected account.
 *
 * Ownership is verified server-side: the account must belong to the signed-in
 * user (checked against their own connected-account list) before Composio is
 * asked to delete it.
 */

const ACCOUNT_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { accountId: string } },
) {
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

  const accountId = params.accountId;
  if (!ACCOUNT_ID_RE.test(accountId)) {
    return NextResponse.json({ error: "Invalid connection id." }, { status: 400 });
  }

  if (!isConfigured()) {
    return NextResponse.json(
      { error: "Integrations aren't set up yet." },
      { status: 503 },
    );
  }

  // Ownership check: only delete accounts attached to this user.
  const listed = await listConnectedAccounts(user.id);
  const owned = listed.configured && listed.accounts.some((a) => a.id === accountId);
  if (!owned) {
    return NextResponse.json({ error: "Connection not found." }, { status: 404 });
  }

  const result = await disconnectAccount(accountId);
  if (!result.configured) {
    return NextResponse.json(
      { error: "Integrations aren't set up yet." },
      { status: 503 },
    );
  }
  if (!result.ok) {
    return NextResponse.json(
      { error: "Could not remove the connection. Please try again." },
      { status: 502 },
    );
  }
  return NextResponse.json({ ok: true });
}
