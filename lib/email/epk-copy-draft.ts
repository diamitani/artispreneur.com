import type { SupabaseClient, User } from "@supabase/supabase-js";

/** Draft only. No import of Resend or the shared send service is allowed here. */
export const EPK_COPY_DELIVERY = "disabled" as const;
const ORIGIN = "https://www.artispreneur.com";
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export interface EpkCopyDraft {
  delivery: typeof EPK_COPY_DELIVERY;
  from: string;
  replyTo: string;
  to: string;
  subject: string;
  text: string;
  html: string;
  kitUrl: string;
}

/** Call only with a current server-verified Auth user, never an intake contact. */
export async function prepareEpkCopyDraft(sb: SupabaseClient, owner: Pick<User, "id" | "email" | "email_confirmed_at">, packageId: string): Promise<EpkCopyDraft | null> {
  if (!owner.id || !owner.email_confirmed_at || !owner.email || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(owner.email)) return null;
  if (!/^epk-[a-zA-Z0-9-]{1,116}$/.test(packageId)) return null;
  const { data, error } = await sb.from("epk_packages").select("package").eq("user_id", owner.id).eq("id", packageId).maybeSingle();
  if (error || !data?.package?.pdfPrintableHtml) return null;
  const artistName = String(data.package.inputs?.artistName || "Your artist project").replace(/[\r\n\u0000-\u001f]/g, " ").slice(0, 120);
  const kitUrl = `${ORIGIN}/app/epk?epk=${encodeURIComponent(packageId)}`;
  const text = `${artistName}, your EPK is saved in My EPKs.\n\nOpen your EPK: ${kitUrl}\n\nSign in with the same Artispreneur account, then choose Download PDF. You can also download the HTML kit, brief and discography CSV there.\n\nThis link opens your saved kit, including any later edits. It does not make your EPK public. Check your photos, facts and contact details before sharing the downloaded file.\n\nArtispreneur\nArt means business.\nNeed help? Reply to this email.`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f6f1e8;color:#1d1b18;font-family:Arial,sans-serif"><main style="max-width:560px;margin:auto;padding:40px 24px"><p style="font-size:14px;font-weight:bold;letter-spacing:2px">ARTISPRENEUR</p><h1 style="font-size:32px;line-height:1.15">Your EPK is saved.</h1><p style="line-height:1.6">${escapeHtml(artistName)}, your EPK is in My EPKs.</p><p style="margin:28px 0"><a href="${escapeHtml(kitUrl)}" style="display:inline-block;background:#1d1b18;color:#fff;padding:15px 22px;text-decoration:none;border-radius:6px">Open my EPK</a></p><p style="line-height:1.6">Sign in with the same Artispreneur account, then choose <strong>Download PDF</strong>. You can also download the HTML kit, brief and discography CSV there.</p><p style="font-size:14px;line-height:1.6">This link opens your saved kit, including any later edits. It does not make your EPK public. Check your photos, facts and contact details before sharing the downloaded file.</p><hr style="border:0;border-top:1px solid #d8d0c4;margin:32px 0"><p style="font-size:14px;line-height:1.6">Art means business.<br>Need help? Reply to this email.</p></main></body></html>`;
  return { delivery: EPK_COPY_DELIVERY, from: "Artispreneur <hello@artispreneur.com>", replyTo: "support@artispreneur.com", to: owner.email, subject: "Your EPK is saved | Artispreneur", text, html, kitUrl };
}
