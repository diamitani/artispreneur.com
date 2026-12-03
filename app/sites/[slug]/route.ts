import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { EpkCompiledPackage } from "@/lib/epk/epk-builder-engine";
import { isValidSiteSlug, WEBSITE_CSP } from "@/lib/epk/publish";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The live one-page artist website. Serves the script-free snapshot taken
 * at publish time (package.website.publishedHtml) behind a locking CSP, so
 * artist content can never execute on the artispreneur.com origin.
 */
export async function GET(_req: NextRequest, { params }: { params: { slug: string } }) {
  const slug = params.slug.toLowerCase();
  const notFound = (lookup: string) =>
    new NextResponse("Not found", { status: 404, headers: { "cache-control": "no-store", "x-site-lookup": lookup } });
  if (!isValidSiteSlug(slug) || !isSupabaseConfigured()) {
    return notFound("invalid");
  }
  const { data, error } = await createServiceClient({ fetchCache: "no-store" }).from("epk_packages")
    .select("package").filter("package->website->>slug", "eq", slug)
    .filter("package->website->>published", "eq", "true").limit(3);
  if (error) return notFound(`error ${String((error as { message?: string })?.message ?? error).slice(0, 80)}`);
  const rows = data ?? [];
  const pkg = rows[0]?.package as EpkCompiledPackage | undefined;
  const html = pkg?.website?.publishedHtml;
  if (!html) return notFound("miss");
  // Temporary diagnostics while we chase a stale-serve report: what the
  // lookup actually saw. No user data beyond the package id.
  const host = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/^https?:\/\//, "").split(".")[0] || "nohost";
  const dbg = `hit n=${rows.length} id=${String(pkg?.id ?? "").slice(-8)} pub=${String(pkg?.website?.published)} at=${pkg?.website?.publishedAt ?? ""} db=${host}`;
  return new NextResponse(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-security-policy": WEBSITE_CSP,
      // The snapshot changes the moment an artist unpublishes or republishes,
      // so neither the CDN nor any other layer may cache it.
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "x-site-lookup": dbg,
    },
  });
}
