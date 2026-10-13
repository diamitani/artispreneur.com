/**
 * GET /api/admin/users — paginated user list for the operator console.
 *
 * Query params:
 *   - page (default: 1)
 *   - limit (default: 50, max: 100)
 *   - tier (optional: "free" | "all_access" | "label")
 *   - search (optional: email substring)
 *
 * Auth: admin role (lib/admin.ts).
 */
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { isSupabaseConfigured, createServiceClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "User list unavailable: Supabase not configured" }, { status: 503 });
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

    if (error || count === null || data === null) {
      console.error("[admin/users] Query error:", error);
      return NextResponse.json(
        { error: "Failed to fetch users" },
        { status: 500 },
      );
    }

    return NextResponse.json({
      users: data,
      total: count,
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
