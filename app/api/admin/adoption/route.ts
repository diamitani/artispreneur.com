import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { createServiceClient } from "@/lib/supabase/server";
import { adoption } from "@/lib/royalties/adoption";

export const dynamic = "force-dynamic";

/** How many artists have an EPK, are in a PRO, and have recorded song registrations. */
export async function GET() {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  const sb = createServiceClient();
  const [packages, epks, profiles, songs] = await Promise.all([
    sb.from("epk_packages").select("user_id").limit(10000),
    sb.from("epks").select("user_id").limit(10000),
    sb.from("profiles").select("user_id,intake,business_identity").limit(10000),
    sb.from("spine_registrations").select("user_id,work_key").eq("source", "self_report").eq("status", "registered").limit(10000),
  ]);
  if (packages.error || epks.error || profiles.error || songs.error) {
    return NextResponse.json({ error: "Source data could not be read." }, { status: 503 });
  }
  return NextResponse.json({ adoption: adoption([...packages.data, ...epks.data], profiles.data, songs.data) });
}
