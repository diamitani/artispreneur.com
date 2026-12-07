/**
 * Transactional email service (Resend).
 *
 * Handles all outbound email: welcome, onboarding drip, checkout receipt,
 * password reset, team invite, and operational alerts.
 *
 * Active only when RESEND_API_KEY is set. Fails silently otherwise —
 * the platform works without email, it just doesn't nurture.
 *
 * PII rule: emails contain the user's email address (required) and
 * their artist/display name when available. Never includes SSN, payment
 * card details, or full Stripe objects.
 */
import "server-only";
import { SOCIAL_FOLLOW_LINE, SOCIAL_LINKS } from "@/lib/social";
import { Resend } from "resend";

const FROM_ADDRESS = "Artispreneur <hello@artispreneur.com>";
const REPLY_TO = "support@artispreneur.com";

let _resend: Resend | null = null;

function getResend(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  if (!_resend) _resend = new Resend(key);
  return _resend;
}

export function isEmailConfigured(): boolean {
  return !!process.env.RESEND_API_KEY;
}

// ---------------------------------------------------------------------------
// Core send function
// ---------------------------------------------------------------------------

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  /** Optional plain-text fallback */
  text?: string;
  /** Optional tags for Resend analytics */
  tags?: Array<{ name: string; value: string }>;
}

export async function sendEmail(params: SendEmailParams): Promise<{ success: boolean; id?: string }> {
  const resend = getResend();
  if (!resend) {
    console.warn("[email] Resend not configured — skipping:", params.subject);
    return { success: false };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: FROM_ADDRESS,
      replyTo: REPLY_TO,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
      tags: params.tags,
    });

    if (error) {
      console.error("[email] Resend error:", error);
      return { success: false };
    }

    return { success: true, id: data?.id };
  } catch (err) {
    console.error("[email] Send failed:", err);
    return { success: false };
  }
}

// ---------------------------------------------------------------------------
// Email templates — inline HTML (no external dependencies)
// ---------------------------------------------------------------------------

function baseTemplate(content: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table role="presentation" width="100%" style="max-width:600px;margin:0 auto;padding:40px 24px;">
    <tr><td>
      <!-- Logo -->
      <div style="margin-bottom:32px;">
        <span style="font-size:20px;font-weight:700;color:#fff;letter-spacing:-0.02em;">🎵 Artispreneur</span>
      </div>
      <!-- Content -->
      ${content}
      <!-- Footer -->
      <div style="margin-top:40px;padding-top:24px;border-top:1px solid #1a1a1a;">
        <p style="font-size:12px;color:#a3a3a3;line-height:1.6;margin:0 0 12px;">
          ${SOCIAL_FOLLOW_LINE}:
          ${SOCIAL_LINKS.map((l) => `<a href="${l.href}" style="color:#fff;">${l.label}</a>`).join(" · ")}
        </p>
        <p style="font-size:12px;color:#525252;line-height:1.6;margin:0;">
          Artispreneur — The Music Business Operating System<br>
          <a href="https://artispreneur.com/legal/terms" style="color:#525252;">Terms</a> · 
          <a href="https://artispreneur.com/legal/privacy" style="color:#525252;">Privacy</a> · 
          <a href="https://artispreneur.com" style="color:#525252;">artispreneur.com</a>
        </p>
      </div>
    </td></tr>
  </table>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Template: Welcome (sent immediately after signup)
// ---------------------------------------------------------------------------

export async function sendWelcomeEmail(to: string, name?: string) {
  const greeting = name ? `Hey ${name}` : "Welcome";
  return sendEmail({
    to,
    subject: "Welcome to Artispreneur 🎵",
    tags: [{ name: "category", value: "welcome" }],
    html: baseTemplate(`
      <h1 style="font-size:28px;font-weight:700;color:#fff;margin:0 0 16px;">${greeting}, welcome to Artispreneur!</h1>
      <p style="font-size:16px;color:#a3a3a3;line-height:1.7;margin:0 0 24px;">
        You just joined the music business operating system built for independent artists.
        Here's what you can do right now:
      </p>
      <div style="background:#111;border:1px solid #1f1f1f;border-radius:12px;padding:24px;margin-bottom:24px;">
        <p style="font-size:14px;color:#d4d4d4;margin:0 0 12px;"><strong style="color:#8b5cf6;">1.</strong> Complete your artist profile — tell us about your music</p>
        <p style="font-size:14px;color:#d4d4d4;margin:0 0 12px;"><strong style="color:#8b5cf6;">2.</strong> Run your first skill — try "Get Your EIN" (it's free)</p>
        <p style="font-size:14px;color:#d4d4d4;margin:0;"><strong style="color:#8b5cf6;">3.</strong> Explore the 138K+ industry directory</p>
      </div>
      <a href="https://artispreneur.com/app" style="display:inline-block;padding:12px 28px;background:linear-gradient(135deg,#8b5cf6,#6366f1);color:#fff;font-size:15px;font-weight:600;text-decoration:none;border-radius:8px;">
        Open Your Dashboard →
      </a>
    `),
    text: `${greeting}, welcome to Artispreneur!\n\nYou just joined the music business operating system. Visit https://artispreneur.com/app to get started.`,
  });
}

// ---------------------------------------------------------------------------
// Template: First Value Nudge (sent 24h after signup if no desk activity)
// ---------------------------------------------------------------------------

export async function sendFirstValueEmail(to: string, name?: string) {
  const greeting = name ? `Hey ${name}` : "Hey there";
  return sendEmail({
    to,
    subject: "Your first AI skill is waiting 🚀",
    tags: [{ name: "category", value: "onboarding-day1" }],
    html: baseTemplate(`
      <h1 style="font-size:24px;font-weight:700;color:#fff;margin:0 0 16px;">${greeting}, ready for your first skill?</h1>
      <p style="font-size:16px;color:#a3a3a3;line-height:1.7;margin:0 0 24px;">
        Most artists start with one of these — each takes under 3 minutes with our AI agents:
      </p>
      <table width="100%" style="margin-bottom:24px;">
        <tr>
          <td style="background:#111;border:1px solid #1f1f1f;border-radius:12px;padding:20px;width:50%;vertical-align:top;">
            <p style="font-size:15px;font-weight:600;color:#fff;margin:0 0 8px;">🏛️ Get Your EIN</p>
            <p style="font-size:13px;color:#737373;margin:0;">Free. Takes 5 min. You need this for everything else.</p>
          </td>
          <td width="12"></td>
          <td style="background:#111;border:1px solid #1f1f1f;border-radius:12px;padding:20px;width:50%;vertical-align:top;">
            <p style="font-size:15px;font-weight:600;color:#fff;margin:0 0 8px;">📋 Form Your LLC</p>
            <p style="font-size:13px;color:#737373;margin:0;">Protect your name. AI walks you through every step.</p>
          </td>
        </tr>
      </table>
      <a href="https://artispreneur.com/app/desks" style="display:inline-block;padding:12px 28px;background:linear-gradient(135deg,#8b5cf6,#6366f1);color:#fff;font-size:15px;font-weight:600;text-decoration:none;border-radius:8px;">
        Open Your Teams →
      </a>
    `),
    text: `${greeting}, your first AI skill is waiting! Visit https://artispreneur.com/app/desks to try "Get Your EIN" — it's free and takes 5 minutes.`,
  });
}

// ---------------------------------------------------------------------------
// Template: 7-Day Check-in (retention)
// ---------------------------------------------------------------------------

export async function sendWeekCheckInEmail(to: string, name?: string) {
  const greeting = name ? `Hey ${name}` : "Hey";
  return sendEmail({
    to,
    subject: "How's it going? 🎶",
    tags: [{ name: "category", value: "onboarding-day7" }],
    html: baseTemplate(`
      <h1 style="font-size:24px;font-weight:700;color:#fff;margin:0 0 16px;">${greeting}, it's been a week!</h1>
      <p style="font-size:16px;color:#a3a3a3;line-height:1.7;margin:0 0 24px;">
        Here are the top things artists unlock in their first month:
      </p>
      <div style="background:#111;border:1px solid #1f1f1f;border-radius:12px;padding:24px;margin-bottom:24px;">
        <p style="font-size:14px;color:#d4d4d4;margin:0 0 12px;">✅ Business entity formed (EIN + LLC)</p>
        <p style="font-size:14px;color:#d4d4d4;margin:0 0 12px;">✅ PRO registration complete (ASCAP/BMI/SESAC)</p>
        <p style="font-size:14px;color:#d4d4d4;margin:0 0 12px;">✅ Electronic Press Kit (EPK) published</p>
        <p style="font-size:14px;color:#d4d4d4;margin:0;">✅ Music catalogue organized with split sheets</p>
      </div>
      <p style="font-size:16px;color:#a3a3a3;line-height:1.7;margin:0 0 24px;">
        Want to unlock everything? All-Access gives you unlimited skill runs, CSV exports, and 5× AI budget for <strong style="color:#fff;">$9.99/month</strong>.
      </p>
      <a href="https://artispreneur.com/pricing" style="display:inline-block;padding:12px 28px;background:linear-gradient(135deg,#8b5cf6,#6366f1);color:#fff;font-size:15px;font-weight:600;text-decoration:none;border-radius:8px;">
        View Plans →
      </a>
    `),
    text: `${greeting}, it's been a week on Artispreneur! Check out what other artists have accomplished and consider upgrading to All-Access ($9.99/month). https://artispreneur.com/pricing`,
  });
}

// ---------------------------------------------------------------------------
// Template: Checkout Receipt
// ---------------------------------------------------------------------------

export async function sendCheckoutReceiptEmail(
  to: string,
  plan: string,
  amount: string,
) {
  return sendEmail({
    to,
    subject: `Receipt: ${plan} subscription activated ✅`,
    tags: [{ name: "category", value: "receipt" }],
    html: baseTemplate(`
      <h1 style="font-size:24px;font-weight:700;color:#fff;margin:0 0 16px;">Payment confirmed 🎉</h1>
      <div style="background:#111;border:1px solid #1f1f1f;border-radius:12px;padding:24px;margin-bottom:24px;">
        <table width="100%">
          <tr><td style="font-size:14px;color:#737373;padding:4px 0;">Plan</td><td style="font-size:14px;color:#fff;text-align:right;">${plan}</td></tr>
          <tr><td style="font-size:14px;color:#737373;padding:4px 0;">Amount</td><td style="font-size:14px;color:#fff;text-align:right;">${amount}</td></tr>
          <tr><td style="font-size:14px;color:#737373;padding:4px 0;">Status</td><td style="font-size:14px;color:#22c55e;text-align:right;">Active ✓</td></tr>
        </table>
      </div>
      <p style="font-size:14px;color:#a3a3a3;line-height:1.7;margin:0 0 24px;">
        Your features are unlocked immediately. Manage your subscription anytime from
        <a href="https://artispreneur.com/billing" style="color:#8b5cf6;">Billing Settings</a>.
      </p>
    `),
    text: `Payment confirmed! Your ${plan} plan (${amount}) is now active. Manage at https://artispreneur.com/billing`,
  });
}

// ---------------------------------------------------------------------------
// Template: Download ready (agent / skill purchase)
// ---------------------------------------------------------------------------

const escapeHtml = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendDownloadReadyEmail(to: string, productName: string, sku: string) {
  const link = `https://www.artispreneur.com/api/downloads/${encodeURIComponent(sku)}`;
  const library = "https://www.artispreneur.com/marketplace?tab=downloads";
  const name = escapeHtml(productName);
  return sendEmail({
    to,
    subject: `Your download is ready: ${productName}`,
    tags: [{ name: "category", value: "download" }],
    html: baseTemplate(`
      <h1 style="font-size:24px;font-weight:700;color:#fff;margin:0 0 16px;">Your download is ready</h1>
      <p style="font-size:16px;color:#a3a3a3;line-height:1.7;margin:0 0 24px;">
        Thanks for buying <strong style="color:#fff;">${name}</strong>. Sign in with this email to download it any time.
        The zip includes an INSTALL.md for Claude, ChatGPT, Cursor, Codex, Grok and any MCP tool.
      </p>
      <a href="${link}" style="display:inline-block;padding:12px 28px;background:#c0272d;color:#fff;font-size:15px;font-weight:600;text-decoration:none;border-radius:8px;">
        Download the zip
      </a>
      <p style="font-size:14px;color:#a3a3a3;line-height:1.7;margin:24px 0 0;">
        All your purchases: <a href="${library}" style="color:#f5c100;">${library}</a>
      </p>
    `),
    text: `Your download is ready: ${productName}. Sign in with this email and download it here: ${link} . All purchases: ${library}`,
  });
}

// ---------------------------------------------------------------------------
// Template: Team Invite
// ---------------------------------------------------------------------------

export async function sendTeamInviteEmail(
  to: string,
  inviterName: string,
  workspaceName: string,
  role: string,
) {
  return sendEmail({
    to,
    subject: `${inviterName} invited you to ${workspaceName} on Artispreneur`,
    tags: [{ name: "category", value: "invite" }],
    html: baseTemplate(`
      <h1 style="font-size:24px;font-weight:700;color:#fff;margin:0 0 16px;">You've been invited! 🤝</h1>
      <p style="font-size:16px;color:#a3a3a3;line-height:1.7;margin:0 0 24px;">
        <strong style="color:#fff;">${inviterName}</strong> invited you to join 
        <strong style="color:#fff;">${workspaceName}</strong> as a <strong style="color:#8b5cf6;">${role}</strong>.
      </p>
      <a href="https://artispreneur.com/signup" style="display:inline-block;padding:12px 28px;background:linear-gradient(135deg,#8b5cf6,#6366f1);color:#fff;font-size:15px;font-weight:600;text-decoration:none;border-radius:8px;">
        Accept Invite →
      </a>
    `),
    text: `${inviterName} invited you to join ${workspaceName} as a ${role} on Artispreneur. Sign up at https://artispreneur.com/signup`,
  });
}

// ---------------------------------------------------------------------------
// Template: Get Official progress (sent when someone saves /official with their email)
// ---------------------------------------------------------------------------

export async function sendOfficialProgressEmail(
  to: string,
  opts: { doneTitles: string[]; nextTitle: string | null; resumeUrl: string },
) {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);
  const doneHtml = opts.doneTitles.length
    ? opts.doneTitles.map((t) => `<p style="font-size:14px;color:#d4d4d4;margin:0 0 8px;">✅ ${esc(t)}</p>`).join("")
    : `<p style="font-size:14px;color:#d4d4d4;margin:0;">Nothing checked off yet. Start with your free EIN.</p>`;
  const next = opts.nextTitle
    ? `<p style="font-size:16px;color:#a3a3a3;line-height:1.7;margin:0 0 24px;">Your next step: <strong style="color:#fff;">${esc(opts.nextTitle)}</strong></p>`
    : `<p style="font-size:16px;color:#a3a3a3;line-height:1.7;margin:0 0 24px;">You finished every step. You're officially in business. 🎉</p>`;
  return sendEmail({
    to,
    subject: opts.nextTitle ? `Your next step: ${opts.nextTitle}` : "You're officially in business 🎉",
    tags: [{ name: "category", value: "get-official" }],
    html: baseTemplate(`
      <h1 style="font-size:26px;font-weight:700;color:#fff;margin:0 0 16px;">Your Get Official checklist</h1>
      <div style="background:#111;border:1px solid #1f1f1f;border-radius:12px;padding:24px;margin-bottom:24px;">${doneHtml}</div>
      ${next}
      <a href="${esc(opts.resumeUrl)}" style="display:inline-block;padding:12px 28px;background:linear-gradient(135deg,#8b5cf6,#6366f1);color:#fff;font-size:15px;font-weight:600;text-decoration:none;border-radius:8px;">
        Pick up where you left off →
      </a>
      <p style="font-size:12px;color:#737373;line-height:1.6;margin:24px 0 0;">Your EIN is always free at IRS.gov. Never pay a website for it, and never email your Social Security number to anyone.</p>
    `),
    text: `Your Get Official checklist\n\nDone: ${opts.doneTitles.join(", ") || "nothing yet"}\nNext: ${opts.nextTitle ?? "all done"}\n\nPick up where you left off: ${opts.resumeUrl}`,
  });
}

// ---------------------------------------------------------------------------
// Free Royalty Health Check (/royalty-check)
// ---------------------------------------------------------------------------

/** Confirmation to the artist: what we'll check, and when to expect the report. */
export async function sendRoyaltyCheckReceivedEmail(
  to: string,
  opts: { artistName: string; songCount: number; atRisk: string[] },
) {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);
  const risks = opts.atRisk.length
    ? `<p style="font-size:15px;color:#a3a3a3;line-height:1.7;margin:0 0 8px;">From your answers, these look like the biggest gaps:</p>${opts.atRisk
        .map((t) => `<p style="font-size:14px;color:#d4d4d4;margin:0 0 6px;">⚠️ ${esc(t)}</p>`)
        .join("")}`
    : `<p style="font-size:15px;color:#a3a3a3;line-height:1.7;margin:0;">From your answers, your setup looks solid. The song-by-song check will tell us for sure.</p>`;
  const songs = `${opts.songCount} song${opts.songCount === 1 ? "" : "s"}`;
  return sendEmail({
    to,
    subject: "We got your Royalty Health Check",
    tags: [{ name: "category", value: "royalty-check" }],
    html: baseTemplate(`
      <h1 style="font-size:26px;font-weight:700;color:#fff;margin:0 0 16px;">Thanks, ${esc(opts.artistName)}</h1>
      <p style="font-size:16px;color:#a3a3a3;line-height:1.7;margin:0 0 24px;">We'll look up your ${songs} in the public databases for the PROs, The MLC and SoundExchange, then email you a report with anything missing and exactly how to fix it. Expect it within 3 business days.</p>
      <div style="background:#111;border:1px solid #1f1f1f;border-radius:12px;padding:24px;margin-bottom:24px;">${risks}</div>
      <p style="font-size:12px;color:#737373;line-height:1.6;margin:0;">We never ask for your passwords or sign in to your accounts, and we don't file anything for you. Reply to this email if you want to add songs.</p>
    `),
    text: `Thanks, ${opts.artistName}\n\nWe'll look up your ${songs} in the public databases for the PROs, The MLC and SoundExchange, then email you a report within 3 business days.\n\n${
      opts.atRisk.length ? `Biggest gaps from your answers:\n${opts.atRisk.map((t) => `- ${t}`).join("\n")}` : "From your answers, your setup looks solid."
    }\n\nWe never ask for your passwords and we don't file anything for you.`,
  });
}

/** Heads-up to the operator that a request is waiting. Only sent when OPERATOR_ALERT_EMAIL is set. */
export async function sendRoyaltyCheckOperatorAlert(opts: { artistName: string; email: string; songCount: number; listeners: string }) {
  const to = process.env.OPERATOR_ALERT_EMAIL;
  if (!to) return { success: false };
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);
  return sendEmail({
    to,
    subject: `New Royalty Health Check: ${opts.artistName}`,
    tags: [{ name: "category", value: "royalty-check-operator" }],
    html: baseTemplate(`
      <h1 style="font-size:22px;font-weight:700;color:#fff;margin:0 0 16px;">New Royalty Health Check</h1>
      <p style="font-size:15px;color:#d4d4d4;line-height:1.7;margin:0 0 24px;">${esc(opts.artistName)} (${esc(opts.email)}) sent ${opts.songCount} songs. Monthly listeners: ${esc(opts.listeners)}.</p>
      <a href="https://www.artispreneur.com/admin/royalty-checks" style="display:inline-block;padding:12px 28px;background:linear-gradient(135deg,#8b5cf6,#6366f1);color:#fff;font-size:15px;font-weight:600;text-decoration:none;border-radius:8px;">Open the queue →</a>
    `),
    text: `New Royalty Health Check: ${opts.artistName} (${opts.email}), ${opts.songCount} songs, ${opts.listeners} monthly listeners.\nhttps://www.artispreneur.com/admin/royalty-checks`,
  });
}
