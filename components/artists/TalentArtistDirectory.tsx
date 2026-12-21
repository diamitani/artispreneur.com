import Link from "next/link";
import ArtistProfileCard from "./ArtistProfileCard";
import { paginateArtists } from "@/lib/talent-index/artist-directory";
import { searchArtistDirectory, TalentIndexUnavailable } from "@/lib/talent-index/server";

/**
 * The 18,041 artist records from the Music Talent Index, as claimable
 * directory profiles. Honest unavailable state until the Supabase import
 * lands; no sample artists are shown as real.
 */
export default async function TalentArtistDirectory({
  q,
  page,
}: {
  q?: string;
  page?: number;
}) {
  let content: React.ReactNode;
  try {
    const result = await searchArtistDirectory({ q, page, pageSize: 48 });
    const paged = paginateArtists(result.results, result.total, result.page, result.pageSize);
    content = (
      <>
        <p className="mt-2 text-ink-soft">
          {paged.total.toLocaleString("en-US")} artist listings from the Music
          Talent Index. Page {paged.page} of {paged.pageCount.toLocaleString("en-US")}.
        </p>
        <form method="get" className="mt-4 flex max-w-xl gap-2">
          <input
            name="index_q"
            defaultValue={q ?? ""}
            placeholder="Search 18,041 artist listings"
            aria-label="Search artist listings"
            className="w-full rounded-md border border-line bg-bg px-3 py-2 text-ink"
          />
          <button type="submit" className="rounded-md bg-ink px-4 py-2 font-semibold text-parchment">
            Search
          </button>
        </form>
        {paged.profiles.length === 0 ? (
          <p className="mt-6 text-ink-soft">No artist listings match yet.</p>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {paged.profiles.map((profile) => (
              <ArtistProfileCard key={profile.publicId} profile={profile} />
            ))}
          </div>
        )}
        <nav className="mt-6 flex gap-3" aria-label="Artist listing pages">
          {paged.page > 1 ? (
            <Link className="font-semibold text-brand" href={`/artists?index_q=${encodeURIComponent(q ?? "")}&index_page=${paged.page - 1}#index-artists`}>
              Previous
            </Link>
          ) : null}
          {paged.page < paged.pageCount ? (
            <Link className="font-semibold text-brand" href={`/artists?index_q=${encodeURIComponent(q ?? "")}&index_page=${paged.page + 1}#index-artists`}>
              Next
            </Link>
          ) : null}
        </nav>
      </>
    );
  } catch (error) {
    const message =
      error instanceof TalentIndexUnavailable
        ? "The 18,041 artist listings are prepared and import-ready. They appear here as soon as the Talent Index database migration and import are applied. No sample artists are shown as real."
        : "Artist listings are temporarily unavailable.";
    content = <p className="mt-2 max-w-3xl leading-relaxed text-ink-soft">{message}</p>;
  }

  return (
    <section id="index-artists" className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
      <h2 className="font-display text-3xl font-bold text-ink">Artist listings from the Talent Index</h2>
      {content}
    </section>
  );
}
