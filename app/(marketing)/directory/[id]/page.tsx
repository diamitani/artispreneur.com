import Link from "next/link";
import { notFound } from "next/navigation";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { PUBLIC_TABLE, canonicalCategory } from "@/lib/directory";
import { SectionHeading } from "@/components/marketing/SectionHeading";

export async function generateMetadata({ params }: { params: { id: string } }) {
  if (!isSupabaseConfigured()) return { title: "Directory" };
  try {
    const sb = createServiceClient();
    const { data } = await sb
      .from(PUBLIC_TABLE)
      .select("name, category")
      .eq("id", params.id)
      .single();
    if (!data) return { title: "Listing not found" };
    return {
      title: `${data.name} | Directory`,
      description: `${data.name} — ${canonicalCategory(data.category)} in the Artispreneur industry directory.`,
    };
  } catch {
    return { title: "Directory" };
  }
}

export default async function DirectoryDetailPage({ params }: { params: { id: string } }) {
  if (!isSupabaseConfigured()) notFound();

  const sb = createServiceClient();
  const { data: listing, error } = await sb
    .from(PUBLIC_TABLE)
    .select("*")
    .eq("id", params.id)
    .single();

  if (error || !listing) notFound();

  const location = [listing.city, listing.state].filter(Boolean).join(", ");

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <Link
        href="/directory"
        className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-brand hover:text-brand-deep"
      >
        ← Back to directory
      </Link>

      <div className="overflow-hidden rounded-ap border border-line bg-elevated shadow-ap">
        <div className="border-b border-line bg-bg px-6 py-8 sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand">
              {canonicalCategory(listing.category)}
            </span>
            {listing.verified && (
              <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                ✓ Verified
              </span>
            )}
            <span className="rounded-full bg-bg px-3 py-1 text-xs font-medium text-ink-soft">
              {listing.verification_status}
            </span>
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {listing.name}
          </h1>
          {location && (
            <p className="mt-2 text-ink-soft">{location}</p>
          )}
        </div>

        <div className="grid gap-8 px-6 py-8 sm:px-8 md:grid-cols-2">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-faint">
              About
            </h2>
            <p className="mt-3 text-ink-soft">
              {listing.description || "No description available."}
            </p>

            {listing.genre && listing.genre.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-ink-faint">
                  Genres
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {listing.genre.map((g: string) => (
                    <span
                      key={g}
                      className="rounded-full border border-line bg-bg px-3 py-1 text-xs font-medium text-ink-soft"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-faint">
              Contact
            </h2>
            <div className="mt-3 space-y-3">
              {listing.url && (
                <a
                  href={listing.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block truncate text-brand hover:text-brand-deep hover:underline"
                >
                  {listing.url} ↗
                </a>
              )}
              <div className="rounded-ap border border-dashed border-line bg-bg p-4">
                <p className="text-sm text-ink-soft">
                  <Link href="/login" className="font-semibold text-brand hover:underline">
                    Sign in
                  </Link>{" "}
                  to see email and phone for this listing.
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-ink-faint">
                Details
              </h3>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-faint">Source</dt>
                  <dd className="font-medium text-ink">{listing.source || "—"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-faint">Added</dt>
                  <dd className="font-medium text-ink">
                    {listing.created_at
                      ? new Date(listing.created_at).toLocaleDateString()
                      : "—"}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 rounded-ap border border-line bg-brand/5 p-6">
        <SectionHeading
          eyebrow="Go further"
          title="Unlock full contact details"
          sub="Sign in to see email and phone for every listing in the directory. Upgrade to Pro for bulk CSV export."
          className="mb-4"
        />
        <div className="flex flex-wrap gap-3">
          <Link
            href="/login"
            className="rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-ap hover:bg-brand-deep"
          >
            Sign in free
          </Link>
          <Link
            href="/directory"
            className="rounded-ap border border-line bg-bg px-5 py-2.5 text-sm font-semibold text-ink hover:border-brand"
          >
            Browse directory
          </Link>
        </div>
      </div>
    </div>
  );
}
