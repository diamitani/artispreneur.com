import { NextRequest, NextResponse } from "next/server";
import { getRequestUser, createServiceClient } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { decryptSmtpPassword, sendSmtpEmail, validateSendInput } from "@/lib/email/smtp";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const headers = { "Cache-Control": "no-store" };

async function identity(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) return null;
  if (req.method !== "GET" && req.headers.get("origin") !== req.nextUrl.origin) return null;
  return user;
}

/** Send one outreach email from the artist's own SMTP mailbox and record it. */
export async function POST(req: NextRequest) {
  const user = await identity(req);
  if (!user) return NextResponse.json({ error: "Sign in from this site to send email." }, { status: 401, headers });
  const rate = await checkEndpointRateLimit(user.id, "chat");
  if (!rate.allowed) return NextResponse.json({ error: "Wait before trying again." }, { status: 429, headers });
  if (Number(req.headers.get("content-length") ?? 0) > 120_000) {
    return NextResponse.json({ error: "Request too large." }, { status: 413, headers });
  }
  let accountId: string;
  let message;
  try {
    const body = JSON.parse(await req.text());
    accountId = typeof body.smtpAccountId === "string" ? body.smtpAccountId : "";
    if (!/^[0-9a-f-]{36}$/i.test(accountId)) {
      return NextResponse.json({ error: "Choose which of your mailboxes to send from." }, { status: 422, headers });
    }
    const parsed = validateSendInput(body);
    if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 422, headers });
    message = parsed;
  } catch {
    return NextResponse.json({ error: "Check the email and try again." }, { status: 422, headers });
  }

  const sb = createServiceClient();
  const { data: account, error: loadError } = await sb
    .from("user_smtp_accounts")
    .select("id,host,port,secure,username,password_enc,from_address,from_name")
    .eq("id", accountId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (loadError || !account) {
    return NextResponse.json({ error: "That mailbox is not on your account." }, { status: 404, headers });
  }

  let password: string;
  try {
    password = decryptSmtpPassword(user.id, account.password_enc as string);
  } catch {
    return NextResponse.json({ error: "Reconnect this mailbox in Settings; its saved login could not be read." }, { status: 422, headers });
  }

  const result = await sendSmtpEmail(
    {
      host: account.host as string,
      port: account.port as number,
      secure: account.secure as boolean,
      username: account.username as string,
      password,
      fromAddress: account.from_address as string,
      fromName: (account.from_name as string | null) ?? undefined,
      label: "",
    },
    message,
  );

  const { data: row } = await sb
    .from("smtp_send_log")
    .insert({
      user_id: user.id,
      smtp_account_id: account.id,
      to_address: message.to,
      subject: message.subject,
      body_text: message.text ?? null,
      body_html: message.html ?? null,
      status: result.ok ? "sent" : "failed",
      error: result.ok ? null : (result.error ?? "send failed"),
      provider_message_id: result.messageId ?? null,
      sent_at: result.ok ? new Date().toISOString() : null,
    })
    .select("id,status,error,provider_message_id,sent_at,created_at")
    .single();

  if (!result.ok) {
    return NextResponse.json({ sent: false, error: result.error ?? "Send failed.", send: row ?? null }, { status: 502, headers });
  }
  return NextResponse.json({ sent: true, send: row ?? null }, { headers });
}

/** The artist's send log (newest first, capped). */
export async function GET(req: NextRequest) {
  const user = await identity(req);
  if (!user) return NextResponse.json({ error: "Sign in to see your sent email." }, { status: 401, headers });
  try {
    const { data, error } = await createServiceClient()
      .from("smtp_send_log")
      .select("id,to_address,subject,status,error,provider_message_id,sent_at,created_at,smtp_account_id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error();
    return NextResponse.json({ sends: data ?? [] }, { headers });
  } catch {
    return NextResponse.json({ error: "Send history is unavailable. Try later." }, { status: 503, headers });
  }
}
