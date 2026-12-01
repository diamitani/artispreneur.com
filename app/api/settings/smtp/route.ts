import { NextRequest, NextResponse } from "next/server";
import { getRequestUser, createServiceClient } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import {
  encryptSmtpPassword,
  validateSmtpInput,
  verifySmtpAccount,
} from "@/lib/email/smtp";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

async function identity(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) return null;
  if (req.method !== "GET" && req.headers.get("origin") !== req.nextUrl.origin) return null;
  return user;
}

/** List the artist's SMTP mailboxes (never the password). */
export async function GET(req: NextRequest) {
  const user = await identity(req);
  if (!user) return NextResponse.json({ error: "Sign in to manage your email sending." }, { status: 401, headers });
  try {
    const { data, error } = await createServiceClient()
      .from("user_smtp_accounts")
      .select("id,label,host,port,secure,username,from_address,from_name,last_verified_at,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });
    if (error) throw new Error();
    return NextResponse.json({ accounts: data ?? [] }, { headers });
  } catch {
    return NextResponse.json({ error: "Mailbox storage is unavailable. Try later." }, { status: 503, headers });
  }
}

/** Add a mailbox: validate, prove the login works, store the password encrypted. */
export async function PUT(req: NextRequest) {
  const user = await identity(req);
  if (!user) return NextResponse.json({ error: "Sign in from this site to manage your email sending." }, { status: 401, headers });
  const rate = await checkEndpointRateLimit(user.id, "chat");
  if (!rate.allowed) return NextResponse.json({ error: "Wait before trying again." }, { status: 429, headers });
  if (Number(req.headers.get("content-length") ?? 0) > 4096) {
    return NextResponse.json({ error: "Request too large." }, { status: 413, headers });
  }
  let input;
  try {
    const raw = await req.text();
    if (raw.length > 4096) return NextResponse.json({ error: "Request too large." }, { status: 413, headers });
    const parsed = validateSmtpInput(JSON.parse(raw));
    if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 422, headers });
    input = parsed;
  } catch {
    return NextResponse.json({ error: "Check the mailbox settings and try again." }, { status: 422, headers });
  }
  const verifyError = await verifySmtpAccount(input);
  if (verifyError) {
    return NextResponse.json({ error: `Could not sign in to that mailbox: ${verifyError}` }, { status: 422, headers });
  }
  try {
    const { data, error } = await createServiceClient()
      .from("user_smtp_accounts")
      .upsert(
        {
          user_id: user.id,
          label: input.label,
          host: input.host,
          port: input.port,
          secure: input.secure,
          username: input.username,
          password_enc: encryptSmtpPassword(user.id, input.password),
          from_address: input.fromAddress,
          from_name: input.fromName ?? null,
          last_verified_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,from_address" },
      )
      .select("id,label,host,port,secure,username,from_address,from_name,last_verified_at")
      .single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ saved: true, account: data }, { headers });
  } catch {
    return NextResponse.json({ error: "Could not save the mailbox. Try later." }, { status: 503, headers });
  }
}

/** Remove a mailbox by id. */
export async function DELETE(req: NextRequest) {
  const user = await identity(req);
  if (!user) return NextResponse.json({ error: "Sign in from this site to manage your email sending." }, { status: 401, headers });
  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Missing mailbox id." }, { status: 422, headers });
  try {
    const { error } = await createServiceClient().from("user_smtp_accounts").delete().eq("id", id).eq("user_id", user.id);
    if (error) throw new Error();
    return NextResponse.json({ deleted: true }, { headers });
  } catch {
    return NextResponse.json({ error: "Could not delete the mailbox. Try later." }, { status: 503, headers });
  }
}
