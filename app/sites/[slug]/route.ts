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
  if (!isValidSiteSlug(slug) || !isSupabaseConfigured()) {
    return new NextResponse("Not found", { status: 404 });
  }
  const { data, error } = await createServiceClient().from("epk_packages")
    .select("package").filter("package->website->>slug", "eq", slug)
    .filter("package->website->>published", "eq", "true").limit(1).maybeSingle();
  if (error) return new NextResponse("Not found", { status: 404 });
  const pkg = data?.package as EpkCompiledPackage | undefined;
  const html = pkg?.website?.publishedHtml;
  if (!html) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-security-policy": WEBSITE_CSP,
      "cache-control": "public, max-age=60, stale-while-revalidate=300",
      "x-content-type-options": "nosniff",
    },
  });
}
