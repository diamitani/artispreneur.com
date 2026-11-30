/**
 * Comped accounts, server side: per-turn cost tracking in the credit ledger
 * (bookkeeping rows only; wallets and reservations are untouched), automatic
 * threshold alerts to Patrick, and the daily report data.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/email/service";
import {
  COMP_ACCOUNTS,
  COMP_OWNER_EMAIL,
  compAccountFor,
  crossedCompAlert,
  type CompAccount,
  type CompReportRow,
} from "@/lib/comp";

/** Total comp spend (USD of model list price) recorded for one user under one grant. */
export async function compSpendUsd(sb: SupabaseClient, userId: string, ref: string): Promise<number> {
  const { data, error } = await sb
    .from("credit_ledger")
    .select("cost_usd")
    .eq("user_id", userId)
    .eq("reason", "usage")
    .eq("ref", ref);
  if (error) throw new Error(`comp spend read failed: ${error.message}`);
  return (data ?? []).reduce((sum, row) => sum + Number(row.cost_usd ?? 0), 0);
}

function alertCopy(comp: CompAccount, kind: "warning" | "exhausted" | "overage", totalUsd: number): { subject: string; text: string } {
  const total = totalUsd.toFixed(4);
  if (kind === "warning") {
    return {
      subject: `Comp alert: ${comp.email} has used 80% of the $${comp.grantUsd} grant`,
      text: `${comp.label}: ${comp.email} has used $${total} of the $${comp.grantUsd.toFixed(2)} model grant. Nothing to do; you get another note when the grant is used up.`,
    };
  }
  if (kind === "exhausted") {
    return {
      subject: `Comp alert: ${comp.email} used up the $${comp.grantUsd} grant`,
      text: `${comp.label}: ${comp.email} has used $${total}, the full $${comp.grantUsd.toFixed(2)} grant. His access continues; from here the model cost bills to the platform AI Gateway balance automatically. You get an email at every $10 past the grant, and the daily report keeps the running total.`,
    };
  }
  return {
    subject: `Comp alert: ${comp.email} is $${(totalUsd - comp.grantUsd).toFixed(2)} past the grant`,
    text: `${comp.label}: ${comp.email} has used $${total} against the $${comp.grantUsd.toFixed(2)} grant. The overage is billing to the platform AI Gateway balance. Reply to stop the comp or raise it.`,
  };
}

/**
 * Record one comped turn's real model cost and alert Patrick when a
 * threshold is crossed. Never throws: comp bookkeeping must not break chat.
 */
export async function trackCompTurn(
  sb: SupabaseClient,
  user: { id: string; email?: string },
  modelId: string,
  costUsd: number,
): Promise<void> {
  try {
    const comp = compAccountFor(user.email);
    if (!comp || !(costUsd > 0)) return;
    const before = await compSpendUsd(sb, user.id, comp.ref);
    const { error } = await sb.from("credit_ledger").insert({
      user_id: user.id,
      bucket: "paid",
      delta: 0,
      reason: "usage",
      ref: comp.ref,
      cost_usd: costUsd,
      model: modelId,
    });
    if (error) {
      console.error(JSON.stringify({ event: "comp_track_failed", error: error.message }));
      return;
    }
    const alert = crossedCompAlert(before, before + costUsd, comp.grantUsd);
    if (alert) {
      const copy = alertCopy(comp, alert.kind, before + costUsd);
      await sendEmail({ to: COMP_OWNER_EMAIL, subject: copy.subject, html: `<p>${copy.text}</p>`, text: copy.text });
    }
  } catch (err) {
    console.error(JSON.stringify({ event: "comp_track_error", error: err instanceof Error ? err.message : String(err) }));
  }
}

/** Per-account rows for the daily report. Unknown sign-ins (no account yet) report zero. */
export async function compReportRows(sb: SupabaseClient, now = new Date()): Promise<CompReportRow[]> {
  const rows: CompReportRow[] = [];
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1));
  const dayEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  for (const comp of COMP_ACCOUNTS) {
    let userId: string | undefined;
    try {
      const { data } = await sb.auth.admin.listUsers({ page: 1, perPage: 1000 });
      userId = data?.users?.find((u) => u.email?.trim().toLowerCase() === comp.email)?.id;
    } catch {
      userId = undefined;
    }
    if (!userId) {
      rows.push({ email: comp.email, label: comp.label, grantUsd: comp.grantUsd, totalUsd: 0, yesterdayUsd: 0, models: [], note: "No sign-in found for this email yet." });
      continue;
    }
    const { data, error } = await sb
      .from("credit_ledger")
      .select("cost_usd, model, created_at")
      .eq("user_id", userId)
      .eq("reason", "usage")
      .eq("ref", comp.ref);
    if (error) {
      // The daily email must still send: report the tracking gap instead of 500ing.
      rows.push({
        email: comp.email,
        label: comp.label,
        grantUsd: comp.grantUsd,
        totalUsd: 0,
        yesterdayUsd: 0,
        models: [],
        note: `Cost tracking could not be read (${error.message.slice(0, 120)}). If this says the credit_ledger table is missing, migration 028 needs to be applied to production.`,
      });
      continue;
    }
    const rowsFor = data ?? [];
    const totalUsd = rowsFor.reduce((sum, r) => sum + Number(r.cost_usd ?? 0), 0);
    const yesterdayUsd = rowsFor
      .filter((r) => {
        const t = new Date(String(r.created_at));
        return t >= dayStart && t < dayEnd;
      })
      .reduce((sum, r) => sum + Number(r.cost_usd ?? 0), 0);
    const models = Array.from(new Set(rowsFor.map((r) => String(r.model ?? "")).filter(Boolean)));
    rows.push({ email: comp.email, label: comp.label, grantUsd: comp.grantUsd, totalUsd, yesterdayUsd, models });
  }
  return rows;
}
