/** Source-backed operator counts. Profile tiers are not payment receipts. */
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { isSupabaseConfigured, createServiceClient } from "@/lib/supabase/server";

import { countOrUnknown, completeRows, tokenTotal } from "@/lib/admin-metrics";

export async function GET() {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Metrics unavailable: Supabase not configured" }, { status: 503 });
  }
  try {
    const sb = createServiceClient();
    const since = new Date(Date.now() - 30 * 86400000).toISOString();
    const [profilesRes, tiersRes, desksRes, itemsRes, budgetsRes, feedbackRes, waitlistRes, signupsRes, codesRes, trialsRes] = await Promise.all([
      sb.from("profiles").select("user_id", { count: "exact", head: true }),
      Promise.all((["all_access", "label"] as const).map(tier =>
        sb.from("profiles").select("user_id", { count: "exact", head: true }).eq("tier", tier))),
      sb.from("desks").select("id", { count: "exact", head: true }),
      sb.from("desk_items").select("id", { count: "exact", head: true }),
      sb.from("token_budgets").select("tokens_used", { count: "exact" }).gte("budget_date", since.slice(0, 10)),
      Promise.all([
        sb.from("agent_feedback").select("id", { count: "exact", head: true }),
        sb.from("agent_feedback").select("id", { count: "exact", head: true }).eq("sentiment", "positive"),
        sb.from("agent_feedback").select("id", { count: "exact", head: true }).eq("sentiment", "negative"),
      ]),
      sb.from("waitlist_leads").select("id", { count: "exact", head: true }),
      sb.from("profiles").select("created_at", { count: "exact" }).gte("created_at", since).order("created_at", { ascending: true }),
      sb.from("redeem_codes").select("code,uses,max_uses,active"),
      sb.from("profiles").select("user_id", { count: "exact", head: true }).eq("subscription_status", "code_trial"),
    ]);
    const total = countOrUnknown(profilesRes);
    const allAccess = countOrUnknown(tiersRes[0]);
    const label = countOrUnknown(tiersRes[1]);
    const free = total !== null && allAccess !== null && label !== null ? Math.max(0, total - allAccess - label) : null;
    const completeSignups = completeRows(signupsRes);
    const dailySignups: Record<string, number> | null = completeSignups ? {} : null;
    if (dailySignups && signupsRes.data) for (const row of signupsRes.data) {
      const day = row.created_at.split("T")[0];
      dailySignups[day] = (dailySignups[day] ?? 0) + 1;
    }
    // PostgREST caps row reads. Never present a capped sample as a total.
    const totalTokensUsed = tokenTotal(budgetsRes);
    return NextResponse.json({
      timestamp: new Date().toISOString(),
      sources: { counts: "Supabase exact counts", tiers: "Profile access tiers, not paid subscriptions (all_access includes free code trials, see redeemCodes.activeTrials)", tokens: "Legacy daily budget ledger only; not provider cost", revenue: "Unavailable: payment reconciliation not connected" },
      users: { total, tiers: { free, all_access: allAccess, label }, recentSignups: countOrUnknown(signupsRes), dailySignups },
      revenue: { mrr: null, paidUsers: null, conversionRate: null },
      product: { totalDesks: countOrUnknown(desksRes), totalDeskItems: countOrUnknown(itemsRes), totalTokensUsed, totalTokensReserved: null,
        feedback: { total: countOrUnknown(feedbackRes[0]), positive: countOrUnknown(feedbackRes[1]), negative: countOrUnknown(feedbackRes[2]) } },
      waitlist: { total: countOrUnknown(waitlistRes) },
      redeemCodes: { codes: codesRes.error ? null : codesRes.data, activeTrials: countOrUnknown(trialsRes) },
    });
  } catch (error) {
    console.error("[admin/metrics] Source unavailable", error instanceof Error ? error.message : "query failed");
    return NextResponse.json({ error: "Metrics unavailable: source query failed" }, { status: 503 });
  }
}
