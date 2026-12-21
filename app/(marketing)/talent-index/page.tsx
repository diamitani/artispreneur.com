import Image from "next/image";
import Link from "next/link";
import { searchTalentIndex, TalentIndexUnavailable } from "@/lib/talent-index/server";
import type { TalentSearchResult } from "@/lib/talent-index/search";

export const metadata = {
  title: "Music Talent Index | Artispreneur",
  description:
    "Search artists, songwriters, producers, engineers, managers, labels, publishers, venues, and music companies by role, genre, skill, and city. Artispreneur is your label workspace and agent.",
};

type PageProps = {
  searchParams?: Record<string, string | undefined>;
};

/**
 * Public Music Talent Index search.
 * Shows real indexed profiles only. When the index is not connected yet,
 * this page says so plainly instead of showing sample people.
 */
export default async function TalentIndexPage({ searchParams }: PageProps) {
  const q = searchParams?.q ?? "";
  const role = searchParams?.role ?? "";
  const genre = searchParams?.genre ?? "";
  const city = searchParams?.city ?? "";
  let result: TalentSearchResult | null = null;
  let unavailable: string | null = null;
  try {
    result = await searchTalentIndex({
      q: q || undefined,
      role: role || undefined,
      genre: genre || undefined,
      city: city || undefined,
      contactRouteOnly: searchParams?.contact_route === "true",
      limit: 48,
    });
  } catch (error) {
    unavailable =
      error instanceof TalentIndexUnavailable
        ? error.message
        : "Music Talent Index search is temporarily unavailable.";
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="flex items-center gap-4">
        <Image
          src="/artispreneur-logo.png"
          alt="Artispreneur"
          width={72}
          height={72}
          priority
        />
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand">
            Artispreneur
          </p>
          <h1 className="font-display text-4xl font-bold text-ink sm:text-5xl">
            Music Talent Index
          </h1>
        </div>
      </div>
      <p className="mt-5 max-w-3xl text-lg leading-relaxed text-ink-soft">
        Your label workspace and agent, with a searchable index of the people
        and companies around the music. Find talent by role, genre, skill,
        and city. Contact routes stay permissioned. Private details are never
        published.
      </p>

      <form method="get" className="mt-8 grid gap-3 rounded-ap border border-line bg-elevated p-4 sm:grid-cols-5">
        <label className="sm:col-span-2">
          <span className="text-sm font-semibold text-ink">Search</span>
          <input
            name="q"
            defaultValue={q}
            placeholder="Name, alias, or company"
            className="mt-1 w-full rounded-md border border-line bg-parchment px-3 py-2 text-ink"
          />
        </label>
        <label>
          <span className="text-sm font-semibold text-ink">Role</span>
          <input
            name="role"
            defaultValue={role}
            placeholder="producer"
            className="mt-1 w-full rounded-md border border-line bg-parchment px-3 py-2 text-ink"
          />
        </label>
        <label>
          <span className="text-sm font-semibold text-ink">Genre</span>
          <input
            name="genre"
            defaultValue={genre}
            placeholder="indie"
            className="mt-1 w-full rounded-md border border-line bg-parchment px-3 py-2 text-ink"
          />
        </label>
        <label>
          <span className="text-sm font-semibold text-ink">City</span>
          <input
            name="city"
            defaultValue={city}
            placeholder="Chicago"
            className="mt-1 w-full rounded-md border border-line bg-parchment px-3 py-2 text-ink"
          />
        </label>
        <div className="flex items-end gap-3 sm:col-span-5">
          <button
            type="submit"
            className="rounded-md bg-ink px-5 py-2 font-semibold text-parchment"
          >
            Search the index
          </button>
          <label className="flex items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" name="contact_route" value="true" defaultChecked={searchParams?.contact_route === "true"} />
            Has a contact route
          </label>
        </div>
      </form>

      {unavailable ? (
        <section className="mt-10 rounded-ap border border-line bg-parchment p-6">
          <h2 className="font-display text-2xl font-bold text-ink">Index not connected yet</h2>
          <p className="mt-2 max-w-2xl leading-relaxed text-ink-soft">{unavailable}</p>
          <p className="mt-2 max-w-2xl leading-relaxed text-ink-soft">
            No sample profiles are shown here. Real profiles appear after the
            data audit, import, and review steps are complete.
          </p>
        </section>
      ) : result && result.total === 0 ? (
        <section className="mt-10 rounded-ap border border-line bg-parchment p-6">
          <h2 className="font-display text-2xl font-bold text-ink">No matches yet</h2>
          <p className="mt-2 text-ink-soft">
            Try a broader role, genre, or city. New profiles are added as
            records are verified and claimed.
          </p>
        </section>
      ) : result ? (
        <>
          <p className="mt-8 text-sm font-semibold uppercase tracking-[0.14em] text-ink-faint">
            {result.total} profile{result.total === 1 ? "" : "s"}
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.results.map((entity) => (
              <Link
                key={entity.publicId}
                href={`/talent-index/${entity.publicId}`}
                className="rounded-ap border border-line bg-elevated p-5 transition hover:border-brand"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
                  {entity.entityType.replace(/_/g, " ")}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-ink">
                  {entity.canonicalName}
                </h2>
                <p className="mt-1 text-sm text-ink-soft">
                  {[entity.city, entity.region, entity.countryCode].filter(Boolean).join(", ") || entity.genres.join(" · ") || entity.roles.map((r) => r.replace(/_/g, " ")).join(" · ") || entity.verificationStatus.replace(/_/g, " ")}
                </p>
                {entity.roles.length > 0 && (
                  <p className="mt-3 text-sm text-ink">
                    {entity.roles.map((r) => r.replace(/_/g, " ")).join(" · ")}
                  </p>
                )}
                {entity.genres.length > 0 && (
                  <p className="mt-1 text-sm text-ink-soft">{entity.genres.join(" · ")}</p>
                )}
                <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-ink-faint">
                  {entity.verificationStatus.replace(/_/g, " ")}
                  {entity.contactRouteExists ? " · Contact route available" : ""}
                </p>
              </Link>
            ))}
          </div>
        </>
      ) : null}
    </main>
  );
}
