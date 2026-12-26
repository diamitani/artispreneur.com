/**
 * Behaviour-triggered nurture campaigns (Build 5).
 *
 * Selection reads real behaviour: chat_message_usage (who hit the free cap),
 * agent_events (who is active), user_api_keys / user_ai_keys (who has BYOK),
 * profiles (signup age). Dedupe lives in email_sends (migration 032) with a
 * 7-day per-campaign cooldown; one run sends at most 50 emails.
 *
 * Mock-safe: without RESEND_API_KEY the shared sendEmail() logs and returns
 * {success:false}; the runner counts those as "mock" and does NOT write a
 * dedupe row, so a later configured run can still send for real.
 * Copy rule: plain words, no em dashes.
 */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendEmail } from "./service";
import { FREE_DAILY_MESSAGES } from "@/lib/agent/usage";

export type CampaignId = "hit-cap" | "byok-day2" | "inactive-3d" | "power-upgrade";

export const CAMPAIGNS: Record<CampaignId, { subject: string; heading: string; body: string; cta: string; href: string }> = {
  "hit-cap": {
    subject: "You used your 20 free messages today",
    heading: "You are out of free messages for today",
    body: "They reset tomorrow. Two ways to keep going right now: add your own free AI key (Gemini or OpenRouter, about two minutes, no cap after that), or upgrade for a much bigger daily allowance.",
    cta: "Get your free key",
    href: "https://www.artispreneur.com/free-ai-key",
  },
  "byok-day2": {
    subject: "The two-minute upgrade that removes your daily cap",
    heading: "Your free key means no daily cap",
    body: "You are active on Artispreneur but still on the shared free plan. A free Google Gemini or OpenRouter key runs Artie on your own quota instead: unlimited messages, same tools, nothing changes in how you work.",
    cta: "Read the free key guide",
    href: "https://www.artispreneur.com/free-ai-key",
  },
  "inactive-3d": {
    subject: "Your artist plan is still waiting",
    heading: "Pick up where you left off",
    body: "You started your Artispreneur plan a few days ago. The first finished thing most artists make is a bio or a press kit, and Artie drafts it from your own facts in one short chat. Your 20 free messages today are untouched.",
    cta: "Open my workspace",
    href: "https://www.artispreneur.com/app/home",
  },
  "power-upgrade": {
    subject: "You keep hitting the free cap, here is the fix",
    heading: "You are a power user now",
    body: "You have used all 20 free messages more than once this week. All-Access raises your daily allowance five times over and unlocks every skill and the full Academy. Or keep it free forever with your own key, your call.",
    cta: "See All-Access",
    href: "https://www.artispreneur.com/pricing",
  },
};

interface Candidate {
  userId: string;
  email: string;
  campaign: CampaignId;
}

const DAY_MS = 86_400_000;
const isoDaysAgo = (n: number) => new Date(Date.now() - n * DAY_MS).toISOString();
const dateDaysAgo = (n: number) => isoDaysAgo(n).slice(0, 10);

async function emailedRecently(sb: SupabaseClient, userId: string, campaign: CampaignId): Promise<boolean> {
  const { data } = await sb
    .from("email_sends")
    .select("id")
    .eq("user_id", userId)
    .eq("campaign", campaign)
    .gte("sent_at", isoDaysAgo(7))
    .limit(1);
  return (data?.length ?? 0) > 0;
}

async function profiles(sb: SupabaseClient): Promise<Array<{ user_id: string; email: string | null; created_at: string }>> {
  const { data } = await sb.from("profiles").select("user_id,email,created_at").limit(1000);
  return (data ?? []) as Array<{ user_id: string; email: string | null; created_at: string }>;
}

/** Reserved test domains. Resend rejects them, which failed the daily run. */
const TEST_ADDRESS = /@(?:example\.(?:com|net|org)|(?:[^@]+\.)?(?:test|example|invalid|localhost))$/i;

/** Build the candidate list from behaviour. Pure selection, no sending. */
export async function selectCampaignCandidates(sb: SupabaseClient): Promise<Candidate[]> {
  const out: Candidate[] = [];
  const seen = new Set<string>();
  const push = (c: Candidate) => {
    const k = `${c.userId}:${c.campaign}`;
    if (seen.has(k) || !c.email || TEST_ADDRESS.test(c.email.trim())) return;
    seen.add(k);
    out.push(c);
  };

  const all = await profiles(sb);
  const byId = new Map(all.map((p) => [p.user_id, p]));

  // (a) hit-cap: used >= the free limit today or yesterday.
  const { data: usageRows } = await sb
    .from("chat_message_usage")
    .select("user_id,usage_date,used")
    .gte("usage_date", dateDaysAgo(1))
    .gte("used", FREE_DAILY_MESSAGES)
    .limit(500);
  const capDays = new Map<string, Set<string>>();
  for (const r of usageRows ?? []) {
    const p = byId.get(r.user_id as string);
    if (p?.email) push({ userId: p.user_id, email: p.email, campaign: "hit-cap" });
    const set = capDays.get(r.user_id as string) ?? new Set<string>();
    set.add(String(r.usage_date));
    capDays.set(r.user_id as string, set);
  }
  // (d) power user: capped on 2+ distinct days in the last 7 days.
  const { data: weekRows } = await sb
    .from("chat_message_usage")
    .select("user_id,usage_date,used")
    .gte("usage_date", dateDaysAgo(7))
    .gte("used", FREE_DAILY_MESSAGES)
    .limit(1000);
  const weekDays = new Map<string, Set<string>>();
  for (const r of weekRows ?? []) {
    const set = weekDays.get(r.user_id as string) ?? new Set<string>();
    set.add(String(r.usage_date));
    weekDays.set(r.user_id as string, set);
  }
  for (const [userId, days] of Array.from(weekDays)) {
    if (days.size < 2) continue;
    const p = byId.get(userId);
    if (p?.email) push({ userId, email: p.email, campaign: "power-upgrade" });
  }

  // Who already has any BYOK key (new multi-provider store or legacy store).
  const byokUsers = new Set<string>();
  for (const table of ["user_api_keys", "user_ai_keys"] as const) {
    const { data } = await sb.from(table).select("user_id").limit(1000);
    for (const r of data ?? []) byokUsers.add(r.user_id as string);
  }
  // Who showed activity in the last 2 days (agent events).
  const { data: events } = await sb
    .from("agent_events")
    .select("user_id")
    .gte("created_at", isoDaysAgo(2))
    .not("user_id", "is", null)
    .limit(1000);
  const activeUsers = new Set((events ?? []).map((e) => e.user_id as string));

  for (const p of all) {
    if (!p.email) continue;
    const ageDays = (Date.now() - new Date(p.created_at).getTime()) / DAY_MS;
    // (b) active, 2+ days old, still no own key.
    if (ageDays >= 2 && !byokUsers.has(p.user_id) && (activeUsers.has(p.user_id) || capDays.has(p.user_id))) {
      push({ userId: p.user_id, email: p.email, campaign: "byok-day2" });
    }
    // (c) signed up 3-7 days ago and never used a chat message.
    if (ageDays >= 3 && ageDays <= 7) {
      const { data: used } = await sb
        .from("chat_message_usage")
        .select("user_id")
        .eq("user_id", p.user_id)
        .limit(1);
      if ((used?.length ?? 0) === 0) push({ userId: p.user_id, email: p.email, campaign: "inactive-3d" });
    }
  }
  return out;
}

export interface CampaignRunResult {
  dryRun: boolean;
  candidates: number;
  sent: number;
  mock: number;
  skippedCooldown: number;
  byCampaign: Record<string, number>;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);

/** Run the campaigns. dryRun returns counts without sending or deduping. */
export async function runCampaigns(sb: SupabaseClient, opts: { dryRun: boolean; max?: number }): Promise<CampaignRunResult> {
  const max = opts.max ?? 50;
  const candidates = await selectCampaignCandidates(sb);
  const result: CampaignRunResult = {
    dryRun: opts.dryRun,
    candidates: candidates.length,
    sent: 0,
    mock: 0,
    skippedCooldown: 0,
    byCampaign: {},
  };
  const emailConfigured = Boolean(process.env.RESEND_API_KEY);

  for (const c of candidates) {
    if (result.sent + result.mock >= max) break;
    if (await emailedRecently(sb, c.userId, c.campaign)) {
      result.skippedCooldown += 1;
      continue;
    }
    result.byCampaign[c.campaign] = (result.byCampaign[c.campaign] ?? 0) + 1;
    if (opts.dryRun) {
      result.mock += 1;
      continue;
    }
    const t = CAMPAIGNS[c.campaign];
    const res = await sendEmail({
      to: c.email,
      subject: t.subject,
      tags: [{ name: "category", value: `campaign-${c.campaign}` }],
      html: `<div style="font-family:-apple-system,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;color:#1a1a1a">
        <h1 style="font-size:24px;margin:0 0 16px">${esc(t.heading)}</h1>
        <p style="font-size:16px;line-height:1.7;color:#444;margin:0 0 24px">${esc(t.body)}</p>
        <a href="${t.href}" style="display:inline-block;padding:12px 28px;background:#c0272d;color:#fff;font-size:15px;font-weight:600;text-decoration:none;border-radius:8px">${esc(t.cta)}</a>
        <p style="font-size:12px;color:#888;line-height:1.6;margin:32px 0 0">Artispreneur, Art Means Business. You get these because you have an Artispreneur account and your recent activity matched this tip.</p>
      </div>`,
      text: `${t.heading}\n\n${t.body}\n\n${t.cta}: ${t.href}`,
    });
    if (res.success) {
      result.sent += 1;
      await sb.from("email_sends").insert({ user_id: c.userId, campaign: c.campaign, provider_id: res.id ?? null });
    } else if (!emailConfigured) {
      result.mock += 1; // no key: counted as mock, no dedupe row, nothing sent
    }
  }
  return result;
}
