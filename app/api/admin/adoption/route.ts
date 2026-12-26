import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { createServiceClient } from "@/lib/supabase/server";
import { adoption, einEntries } from "@/lib/royalties/adoption";

export const dynamic = "force-dynamic";

/** How many artists have an EPK, are in a PRO, and have recorded song registrations. */
export async function GET() {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  const sb = createServiceClient();
  const [packages, epks, profiles, songs, eins] = await Promise.all([
    sb.from("epk_packages").select("user_id").limit(10000),
    sb.from("epks").select("user_id").limit(10000),
    sb.from("profiles").select("user_id,intake,business_identity").limit(10000),
    sb.from("spine_registrations").select("user_id,work_key").eq("source", "self_report").eq("status", "registered").limit(10000),
    sb.from("artist_ein").select("user_id,status,started_at,completed_at").limit(10000),
  ]);
  if (packages.error || epks.error || profiles.error || songs.error || eins.error) {
    return NextResponse.json({ error: "Source data could not be read." }, { status: 503 });
  }
  // Profiles outlive deleted accounts; count only rows that belong to a live account.
  const live = new Map<string, string>();
  for (let page = 1; page <= 100; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return NextResponse.json({ error: "Source data could not be read." }, { status: 503 });
    data.users.forEach((u) => live.set(u.id, u.email ?? u.id));
    if (data.users.length < 1000) break;
  }
  const mine = <T extends { user_id: string | null }>(rows: T[]) => rows.filter((r) => r.user_id && live.has(r.user_id));
  return NextResponse.json({
    adoption: adoption(mine([...packages.data, ...epks.data]), mine(profiles.data), mine(songs.data)),
    ein: einEntries(eins.data, live),
  });
}
