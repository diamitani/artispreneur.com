import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { sendEmail, isEmailConfigured } from "@/lib/email/service";
import { COMP_OWNER_EMAIL, buildCompReportText } from "@/lib/comp";
import { compReportRows } from "@/lib/comp-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/cron/comp-report — daily comped-account model spend report to
 * Patrick (his 2026-11-25 instruction: "create a process for this and send
 * to my email daily"). Same CRON_SECRET protection as resend-nudges.
 * ?dry=1 returns the report text without sending.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured." }, { status: 503 });
  }
  const auth = req.headers.get("authorization");
  const provided = auth?.startsWith("Bearer ") ? auth.slice(7) : req.headers.get("x-cron-secret");
  if (provided !== secret) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }
  try {
    const rows = await compReportRows(createServiceClient());
    const date = new Date().toISOString().slice(0, 10);
    console.log(JSON.stringify({ event: "comp_report_fired", date }));
    const text = buildCompReportText(rows, date);
    if (req.nextUrl.searchParams.get("dry") === "1") {
      return NextResponse.json({ ok: true, dry: true, report: text });
    }
    if (!isEmailConfigured()) {
      return NextResponse.json({ ok: false, error: "Email is not configured.", report: text }, { status: 503 });
    }
    const result = await sendEmail({
      to: COMP_OWNER_EMAIL,
      subject: `Comp model spend — daily report (${date})`,
      html: `<pre style="font-family:ui-monospace,Menlo,monospace;font-size:13px;white-space:pre-wrap">${text.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</pre>`,
      text,
    });
    console.log(JSON.stringify({ event: "comp_report", date, rows: rows.length, notes: rows.filter((r) => r.note).length, sent: result.success }));
    return NextResponse.json({ ok: result.success, sent: result.success });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Comp report failed";
    return NextResponse.json({ ok: false, error: message.slice(0, 200) }, { status: 500 });
  }
}
