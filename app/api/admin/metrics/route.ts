/**
 * GET /api/admin/metrics — operator dashboard metrics.
 *
 * Returns aggregated platform stats for the admin console:
 * - Total users, signups by day, tier distribution
 * - MRR estimate, subscription counts
 * - Desk usage (sessions, skills executed)
 * - AI token spend
 *
 * Auth: requires authenticated user with operator email (hardcoded allowlist).
 * This is a temporary superadmin check for pre-funding; replace with
 * a proper role system post-Series A.
 */
import { NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";
import { isSupabaseConfigured, createServiceClient } from "@/lib/supabase/server";

// Operator email allowlist — replace with a proper role system
const OPERATOR_EMAILS = [
  "patrick@artispreneur.com",
  "patrick@diamitani.com",
  // Add more as needed
];

export async function GET() {
  // --- Auth ---
  const user = await getRequestUser();
  if (!user?.email || !OPERATOR_EMAILS.includes(user.email.toLowerCase())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      error: "Supabase not configured",
      mock: true,
      metrics: getMockMetrics(),
    });
  }

  const sb = createServiceClient();

  try {
    // Parallel queries for all metrics
    const [
      profilesRes,
      tiersRes,
      desksRes,
      deskItemsRes,
      budgetsRes,
      feedbackRes,
      waitlistRes,
      recentSignupsRes,
    ] = await Promise.all([
      // Total users
      sb.from("profiles").select("user_id", { count: "exact", head: true }),
      // Tier distribution
      sb.from("profiles").select("tier"),
      // Desk count
      sb.from("desks").select("id", { count: "exact", head: true }),
      // Desk items (skill outputs)
      sb.from("desk_items").select("id", { count: "exact", head: true }),
      // Token budget usage (last 30 days)
      sb.from("token_budgets")
        .select("tokens_used,tokens_reserved")
        .gte("period_start", new Date(Date.now() - 30 * 86400000).toISOString()),
      // Feedback
      sb.from("agent_feedback").select("sentiment", { count: "exact" }),
      // Waitlist
      sb.from("waitlist_leads").select("id", { count: "exact", head: true }),
      // Recent signups (last 30 days)
      sb.from("profiles")
        .select("created_at")
        .gte("created_at", new Date(Date.now() - 30 * 86400000).toISOString())
        .order("created_at", { ascending: true }),
    ]);

    // Compute tier distribution
    const tiers: Record<string, number> = { free: 0, all_access: 0, label: 0 };
    if (tiersRes.data) {
      for (const row of tiersRes.data) {
        const t = (row as { tier?: string }).tier || "free";
        tiers[t] = (tiers[t] || 0) + 1;
      }
    }

    // Compute token usage
    let totalTokensUsed = 0;
    let totalTokensReserved = 0;
    if (budgetsRes.data) {
      for (const row of budgetsRes.data) {
        const r = row as { tokens_used?: number; tokens_reserved?: number };
        totalTokensUsed += r.tokens_used || 0;
        totalTokensReserved += r.tokens_reserved || 0;
      }
    }

    // Compute feedback sentiment
    const feedback = { positive: 0, negative: 0, total: feedbackRes.count || 0 };
    if (feedbackRes.data) {
      for (const row of feedbackRes.data) {
        const r = row as { sentiment?: string };
        if (r.sentiment === "positive") feedback.positive++;
        else if (r.sentiment === "negative") feedback.negative++;
      }
    }

    // Daily signups for chart
    const dailySignups: Record<string, number> = {};
    if (recentSignupsRes.data) {
      for (const row of recentSignupsRes.data) {
        const day = (row as { created_at: string }).created_at.split("T")[0];
        dailySignups[day] = (dailySignups[day] || 0) + 1;
      }
    }

    // MRR estimate
    const mrr =
      (tiers.all_access || 0) * 9.99 + // $9.99/month (earlier annual subscribers are approximated at the same rate)
      (tiers.label || 0) * 99; // $99/mo/seat

    return NextResponse.json({
      timestamp: new Date().toISOString(),
      users: {
        total: profilesRes.count || 0,
        tiers,
        recentSignups: recentSignupsRes.data?.length || 0,
        dailySignups,
      },
      revenue: {
        mrr: Math.round(mrr * 100) / 100,
        paidUsers: (tiers.all_access || 0) + (tiers.label || 0),
        conversionRate:
          profilesRes.count && profilesRes.count > 0
            ? Math.round(
                (((tiers.all_access || 0) + (tiers.label || 0)) /
                  profilesRes.count) *
                  10000,
              ) / 100
            : 0,
      },
      product: {
        totalDesks: desksRes.count || 0,
        totalDeskItems: deskItemsRes.count || 0,
        totalTokensUsed,
        totalTokensReserved,
        feedback,
      },
      waitlist: {
        total: waitlistRes.count || 0,
      },
    });
  } catch (err) {
    console.error("[admin/metrics] Query error:", err);
    return NextResponse.json(
      { error: "Failed to fetch metrics" },
      { status: 500 },
    );
  }
}

function getMockMetrics() {
  return {
    timestamp: new Date().toISOString(),
    users: {
      total: 0,
      tiers: { free: 0, all_access: 0, label: 0 },
      recentSignups: 0,
      dailySignups: {},
    },
    revenue: { mrr: 0, paidUsers: 0, conversionRate: 0 },
    product: {
      totalDesks: 0,
      totalDeskItems: 0,
      totalTokensUsed: 0,
      totalTokensReserved: 0,
      feedback: { positive: 0, negative: 0, total: 0 },
    },
    waitlist: { total: 0 },
  };
}
