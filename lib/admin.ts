/**
 * Admin authorization (server-only).
 *
 * Game plan 4.2 item 2: admin access is granted by the `role` column on
 * public.profiles (migration 020), not by a hardcoded email list. Adding a
 * second operator is now a data change (`update profiles set role='admin'`),
 * not a code change.
 *
 * Bootstrap fallback: the founder's operator emails are still honored while
 * migration 020 rolls out, so a deploy that lands before the migration can
 * never lock Patrick out of his own admin console. Remove the fallback once
 * the role column is verified in production.
 */
import "server-only";
import { hasVerifiedAdminRole } from "@/lib/admin-role";
import { NextResponse } from "next/server";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

const BOOTSTRAP_OPERATOR_EMAILS = [
  "patrick@artispreneur.com",
  "patrick@diamitani.com",
];

export async function isAdmin(): Promise<boolean> {
  const user = await getRequestUser();
  const email = user?.email?.toLowerCase();
  if (!email) return false;

  // Bootstrap: founder emails always pass (see header comment).
  if (BOOTSTRAP_OPERATOR_EMAILS.includes(email)) return true;

  if (!isSupabaseConfigured() || !user) return false;
  try {
    const sb = createServiceClient();
    const { data, error } = await sb
      .from("profiles")
      .select("user_id,role")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) return false;
    return hasVerifiedAdminRole(user.id, data);
  } catch {
    return false;
  }
}

/**
 * Use at the top of admin route handlers:
 *   const forbidden = await requireAdmin();
 *   if (forbidden) return forbidden;
 */
export async function requireAdmin(): Promise<NextResponse | null> {
  if (await isAdmin()) return null;
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}
