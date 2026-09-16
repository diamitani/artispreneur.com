import { NextResponse } from "next/server";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getCourse } from "@/lib/content";

/**
 * GET /api/academy/verify/[code]
 * Public. Verify a certificate code. Returns only what's needed to prove
 * authenticity — no personal data about the earner.
 */
export async function GET(
  _req: Request,
  { params }: { params: { code: string } },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Academy backend is not configured" }, { status: 503 });
  }
  const code = decodeURIComponent(params.code).trim().toUpperCase();
  if (!/^AP-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) {
    return NextResponse.json({ valid: false }, { status: 404 });
  }

  const db = createServiceClient();
  const { data: cert } = await db
    .from("academy_certificates")
    .select("course_slug, issued_at")
    .eq("code", code)
    .maybeSingle();

  if (!cert) {
    return NextResponse.json({ valid: false }, { status: 404 });
  }

  return NextResponse.json({
    valid: true,
    code,
    courseSlug: cert.course_slug,
    courseTitle: getCourse(cert.course_slug)?.title ?? cert.course_slug,
    issuedAt: cert.issued_at,
    issuer: "Artispreneur Academy",
  });
}
