import "server-only";
import { getRequestUser, createServiceClient } from "@/lib/supabase/server";
import { connectAccess, type ConnectAccess } from "@/lib/connect-authorization";

/** Deny before any provider read or effect, including when the mapping cannot be read. */
export async function requireConnectOwner(accountId: string): Promise<ConnectAccess> {
  const user = await getRequestUser();
  if (!user) return connectAccess(null, null);
  try {
    const { data, error } = await createServiceClient()
      .from("connect_accounts").select("user_id")
      .eq("stripe_account_id", accountId).maybeSingle();
    return connectAccess(user.id, data?.user_id ?? null, Boolean(error));
  } catch {
    return connectAccess(user.id, null, true);
  }
}
