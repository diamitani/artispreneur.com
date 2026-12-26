import { NextRequest, NextResponse } from "next/server";
import { requireVaultUser } from "@/lib/vault/api";
import { catalogScopeError } from "@/lib/catana/workspace-safety";
import { filingRow, parseFiling } from "@/lib/royalties/song-registry";

export const runtime = "nodejs";

/** Record a PRO work ID the artist got from the PRO's own site. */
export async function POST(req: NextRequest) {
  const auth = await requireVaultUser("folders");
  if ("error" in auth) return auth.error;
  const scope = await catalogScopeError(auth.sb, auth.user.id);
  if (scope) return NextResponse.json({ error: scope.error }, { status: 403 });
  const filing = parseFiling(await req.json().catch(() => null));
  if ("error" in filing) return NextResponse.json(filing, { status: 422 });
  const { data: track } = await auth.sb
    .from("catalog_tracks").select("title").eq("id", filing.trackId).eq("user_id", auth.user.id).maybeSingle();
  if (!track) return NextResponse.json({ error: "That song isn't in your catalogue." }, { status: 404 });
  const { data, error } = await auth.sb
    .from("spine_registrations")
    .upsert(filingRow(auth.user.id, String(track.title), filing, new Date().toISOString().slice(0, 10)), { onConflict: "user_id,work_key,registry" })
    .select("id,registry,external_ref,lookup_date")
    .single();
  if (error || !data) return NextResponse.json({ error: "Couldn't save. Try again." }, { status: 503 });
  return NextResponse.json({ filing: { id: data.id, registry: data.registry, workId: data.external_ref, date: data.lookup_date } });
}

/** Remove a work ID the artist recorded. Only their own self-reported rows. */
export async function DELETE(req: NextRequest) {
  const auth = await requireVaultUser("folders");
  if ("error" in auth) return auth.error;
  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Unknown record." }, { status: 422 });
  const { error } = await auth.sb.from("spine_registrations").delete().eq("id", id).eq("user_id", auth.user.id).eq("source", "self_report");
  if (error) return NextResponse.json({ error: "Couldn't remove. Try again." }, { status: 503 });
  return NextResponse.json({ ok: true });
}
