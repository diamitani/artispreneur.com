import Link from "next/link";
import { notFound } from "next/navigation";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { academyCourseTitle } from "@/lib/academy-course-title";
import { pageMetadata } from "@/lib/seo/site";

export async function generateMetadata({ params }: { params: { code: string } }) {
  const code = decodeURIComponent(params.code).toUpperCase();
  return pageMetadata({
    title: `Certificate ${code}`,
    description: `Verify Artispreneur Academy certificate ${code}.`,
    path: `/academy/certificate/${encodeURIComponent(params.code)}`,
  });
}

/**
 * /academy/certificate/[code] — public certificate verification page.
 * Anyone with the link can confirm a certificate is genuine.
 */
export default async function CertificatePage({ params }: { params: { code: string } }) {
  if (!isSupabaseConfigured()) notFound();
  const code = decodeURIComponent(params.code).trim().toUpperCase();
  if (!/^AP-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) notFound();

  const db = createServiceClient();
  const { data: cert } = await db
    .from("academy_certificates")
    .select("course_slug, issued_at")
    .eq("code", code)
    .maybeSingle();
  if (!cert) notFound();

  const courseTitle = academyCourseTitle(cert.course_slug);
  const issued = new Date(cert.issued_at).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
      <div className="overflow-hidden rounded-ap border-2 border-gold bg-gold-soft shadow-ap">
        <div className="border-b border-gold/40 bg-ink px-8 py-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">
            Artispreneur Academy
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-white">
            Certificate of Completion
          </h1>
        </div>
        <div className="px-8 py-10 text-center">
          <p className="text-sm uppercase tracking-[0.2em] text-ink-faint">
            This certifies completion of
          </p>
          <p className="mt-3 font-display text-2xl font-bold text-ink sm:text-3xl">
            {courseTitle ?? cert.course_slug}
          </p>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-soft">
            The earner completed all guided sections and passed every knowledge
            check — demonstrating real understanding, not just watch time.
          </p>
          <div className="mx-auto mt-8 grid max-w-md gap-4 text-left sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-elevated p-4">
              <p className="text-xs uppercase tracking-widest text-ink-faint">Issued</p>
              <p className="mt-1 font-semibold text-ink">{issued}</p>
            </div>
            <div className="rounded-xl border border-line bg-elevated p-4">
              <p className="text-xs uppercase tracking-widest text-ink-faint">
                Certificate code
              </p>
              <p className="mt-1 font-mono font-semibold text-ink">{code}</p>
            </div>
          </div>
          <p className="mt-8 inline-flex items-center gap-2 rounded-full bg-green-50 px-5 py-2 text-sm font-semibold text-green-800">
            ✓ Verified genuine — Artispreneur Academy
          </p>
        </div>
      </div>
      <div className="mt-8 text-center">
        <Link href="/academy" className="text-sm font-medium text-brand hover:underline">
          ← Browse all Academy courses
        </Link>
      </div>
    </div>
  );
}
