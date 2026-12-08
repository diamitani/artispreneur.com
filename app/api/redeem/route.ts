import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRequestUser, createServiceClient } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const Body = z.object({ code: z.string().min(3).max(40) });

/** POST /api/redeem { code } -> grants the code's free trial to a free account. */
export async function POST(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ ok: false, error: "Sign in to redeem a code." }, { status: 401 });
  const rate = await checkEndpointRateLimit(user.id, "redeem-code");
  if (!rate.allowed) {
    return NextResponse.json({ ok: false, error: "Too many tries. Wait a minute and try again." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Enter your code." }, { status: 422 });
  const { data, error } = await createServiceClient().rpc("redeem_code", { p_code: parsed.data.code, p_user_id: user.id });
  if (error || !data) return NextResponse.json({ ok: false, error: "Could not redeem right now. Try again shortly." }, { status: 500 });
  const res = data as { ok: boolean; error?: string; days?: number; ends_at?: string };
  return NextResponse.json(res, { status: res.ok ? 200 : 400 });
}
