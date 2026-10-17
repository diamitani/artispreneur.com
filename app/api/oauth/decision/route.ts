import { NextRequest, NextResponse } from "next/server";
import { createServerAuthClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/** POST from /oauth/consent: approve or deny an MCP client's access, then send the browser back to it. */
export async function POST(req: NextRequest) {
  // Same-site form posts only.
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const form = await req.formData().catch(() => null);
  const id = String(form?.get("authorization_id") ?? "");
  const decision = String(form?.get("decision") ?? "");
  if (!/^[A-Za-z0-9-]{8,80}$/.test(id) || !["approve", "deny"].includes(decision)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const supabase = createServerAuthClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(`/oauth/consent?authorization_id=${id}`)}`, req.url), 303);
  const { data, error } = decision === "approve"
    ? await supabase.auth.oauth.approveAuthorization(id, { skipBrowserRedirect: true })
    : await supabase.auth.oauth.denyAuthorization(id, { skipBrowserRedirect: true });
  if (error || !data?.redirect_url) {
    return NextResponse.redirect(new URL(`/oauth/consent?authorization_id=${id}`, req.url), 303);
  }
  return NextResponse.redirect(data.redirect_url, 303);
}
