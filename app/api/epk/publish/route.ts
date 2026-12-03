import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import type { EpkCompiledPackage } from "@/lib/epk/epk-builder-engine";
import { isValidSiteSlug, sanitizeWebsiteHtml, slugifyArtistSite } from "@/lib/epk/publish";

export const runtime = "nodejs";

/**
 * Publish or unpublish an EPK package as a live one-page artist website at
 * /sites/<slug>. No schema change: the publish payload lives inside the
 * package JSON (package.website).
 */
export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Storage not configured" }, { status: 503 });
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  let body: { id?: unknown; publish?: unknown; slug?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const id = typeof body.id === "string" ? body.id : "";
  const publish = body.publish === true;
  if (!id || id.length > 120) return NextResponse.json({ error: "Invalid EPK id" }, { status: 422 });

  const sb = createServiceClient();
  const { data: row, error: loadError } = await sb.from("epk_packages")
    .select("package").eq("user_id", user.id).eq("id", id).maybeSingle();
  if (loadError) return NextResponse.json({ error: "Could not load EPK" }, { status: 503 });
  const pkg = row?.package as EpkCompiledPackage | undefined;
  if (!pkg) return NextResponse.json({ error: "EPK not found" }, { status: 404 });

  if (!publish) {
    if (pkg.website) pkg.website = { ...pkg.website, published: false };
    const { error } = await sb.from("epk_packages").upsert(
      { user_id: user.id, id: pkg.id, package: pkg, updated_at: new Date().toISOString() },
      { onConflict: "user_id,id" },
    );
    if (error) return NextResponse.json({ error: "Could not save EPK" }, { status: 503 });
    return NextResponse.json({ ok: true, published: false });
  }

  const slug = slugifyArtistSite(typeof body.slug === "string" && body.slug.trim() ? body.slug : pkg.inputs.artistName);
  if (!isValidSiteSlug(slug)) return NextResponse.json({ error: "Slug needs letters or numbers" }, { status: 422 });

  // One slug, one site: check across every published package except this one.
  const { data: taken, error: slugError } = await sb.from("epk_packages")
    .select("user_id,id").filter("package->website->>slug", "eq", slug)
    .filter("package->website->>published", "eq", "true").limit(5);
  if (slugError) return NextResponse.json({ error: "Could not check slug" }, { status: 503 });
  const conflict = (taken ?? []).find((r) => !(r.user_id === user.id && r.id === pkg.id));
  if (conflict) return NextResponse.json({ error: "That site address is taken; try another" }, { status: 409 });

  pkg.website = {
    published: true,
    slug,
    publishedHtml: sanitizeWebsiteHtml(pkg.htmlOutput),
    publishedAt: new Date().toISOString(),
  };
  const { error } = await sb.from("epk_packages").upsert(
    { user_id: user.id, id: pkg.id, package: pkg, updated_at: new Date().toISOString() },
    { onConflict: "user_id,id" },
  );
  if (error) return NextResponse.json({ error: "Could not save EPK" }, { status: 503 });
  return NextResponse.json({ ok: true, published: true, slug, path: `/sites/${slug}` });
}
