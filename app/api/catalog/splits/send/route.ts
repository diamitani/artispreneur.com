import { NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";

export const runtime = "nodejs";

/** This legacy catalog path has no delivery provider or receipt. Never mark a sheet sent. */
export async function POST() {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  return NextResponse.json({
    success: false,
    sent: false,
    error: "Sending this catalog split draft for signature is not available. Nothing was sent. Download the unsigned draft for review and arrange signatures separately.",
  }, { status: 503 });
}
