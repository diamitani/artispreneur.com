/**
 * GET /api/admin/users — paginated user list for the operator console.
 *
 * Query params:
 *   - page (default: 1)
 *   - limit (default: 50, max: 100)
 *   - tier (optional: "free" | "all_access" | "label")
 *   - search (optional: email substring)
 *
 * Auth: operator email allowlist (same as /api/admin/metrics).
 */
import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";
import { isSupabaseConfigured, createServiceClient } from "@/lib/supabase/server";

const OPERATOR_EMAILS = [
  "patrick@artispreneur.com",
  "patrick@diamitani.com",
];

export async function GET(req: NextRequest) {
  const user = await getRequestUser();
  if (!user?.email || !OPERATOR_EMAILS.includes(user.email.toLowerCase())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ users: [], total: 0, page: 1, limit: 50 });
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 50));
  const tierFilter = searchParams.get("tier");
  const search = searchParams.get("search")?.trim();
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const sb = createServiceClient();

  try {
    let query = sb
      .from("profiles")
      .select(
        "user_id,email,tier,subscription_status,subscription_seats,stripe_customer_id,created_at,updated_at",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(from, to);

    if (tierFilter) {
      query = query.eq("tier", tierFilter);
    }
    if (search) {
      query = query.ilike("email", `%${search}%`);
    }

    const { data, count, error } = await query;

    if (error) {
      console.error("[admin/users] Query error:", error);
      return NextResponse.json(
        { error: "Failed to fetch users" },
        { status: 500 },
      );
    }

    return NextResponse.json({
      users: data || [],
      total: count || 0,
      page,
      limit,
    });
  } catch (err) {
    console.error("[admin/users] Error:", err);
    return NextResponse.json(
      { error: "Failed to fetch users" },
      { status: 500 },
    );
  }
}
