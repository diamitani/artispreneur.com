import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import { AI_PLANS, isAiPlan } from "./plans";
import { getTier } from "@/lib/entitlements";
export async function aiAllowance(userId: string): Promise<number> {
  const sb = createServiceClient();
  if (process.env.ARTISPRENEUR_AI_PLANS_ENABLED !== "true") { const tier = await getTier(sb, userId); return tier === "pro" ? 2000000 : tier === "label" ? 1000000 : tier === "all_access" ? 500000 : 0; }
  const { data, error } = await sb.from("user_ai_subscriptions").select("plan,status").eq("user_id", userId).maybeSingle();
  if (error) throw new Error("ai_entitlement_unavailable");
  if (data && isAiPlan(data.plan) && ["active","trialing"].includes(data.status)) return AI_PLANS[data.plan].dailyTokens;
  // Grandfather existing paid subscriptions; never reprice them implicitly.
  const tier = await getTier(sb, userId);
  return tier === "pro" ? 2000000 : tier === "label" ? 1000000 : tier === "all_access" ? 500000 : 0;
}
