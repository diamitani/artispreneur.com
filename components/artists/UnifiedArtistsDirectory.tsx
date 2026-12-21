import Link from "next/link";
import ArtistProfileCard from "./ArtistProfileCard";
import {
  artistDirectoryHref,
  type ArtistDirectoryFacets,
  type ArtistDirectoryFilters,
  type ArtistDirectoryPage,
} from "@/lib/talent-index/artist-directory";

const selectClass =
  "rounded-md border border-line bg-bg px-3 py-2 text-sm text-ink";
const labelClass = "flex flex-col gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-ink-faint";

/**
 * ONE unified artist directory: claimed artist pages and Talent Index
 * listings together, grid or table, server pagination, real filters.
 * Every control is a URL search param so views are shareable.
 */
export default function UnifiedArtistsDirectory({
  filters,
  paged,
  facets,
  directoryTotal,
}: {
  filters: ArtistDirectoryFilters;
  paged: ArtistDirectoryPage;
  facets: ArtistDirectoryFacets;
  directoryTotal: number;
}) {
  const first = paged.total === 0 ? 0 : (paged.page - 1) * paged.pageSize + 1;
  const last = Math.min(paged.page * paged.pageSize, paged.total);
  const pageNumbers = Array.from(
    new Set(
      [1, paged.page - 1, paged.page, paged.page + 1, paged.pageCount].filter(
        (n) => n >= 1 && n <= paged.pageCount,
      ),
    ),
  ).sort((a, b) => a - b);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-[22px] bg-black px-6 py-6 text-[#F5F1E8] sm:px-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FFCF00]">Artist directory</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {directoryTotal.toLocaleString("en-US")} artists. One directory.
          </h1>
          <p className="mt-1 text-sm text-[#DAD2BE]">Claimed pages and Talent Index listings together. Claim yours.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/directory" className="rounded-full border border-[#37322A] px-4 py-2 text-sm font-semibold text-[#F5F1E8] hover:border-[#EAB300]">Industry contacts</Link>
          <Link href="/talent-index" className="rounded-full border border-[#37322A] px-4 py-2 text-sm font-semibold text-[#F5F1E8] hover:border-[#EAB300]">Talent Index</Link>
          <Link href="/intake" className="rounded-full bg-[#EAB300] px-4 py-2 text-sm font-bold text-black hover:bg-[#FFCF00]">Create a free account</Link>
        </div>
      </header>

      <form method="get" className="mt-6 grid gap-3 rounded-[22px] border border-line bg-card p-5 sm:grid-cols-2 lg:grid-cols-4" aria-label="Filter artists">
        <label className={labelClass}>
          Search name
          <input name="q" defaultValue={filters.q ?? ""} placeholder="Search artists" className={selectClass} />
        </label>
        <label className={labelClass}>
          Role
          <select name="role" defaultValue={filters.role ?? ""} className={selectClass}>
            <option value="">All roles</option>
            {facets.roles.map((r) => (
              <option key={r.value} value={r.value}>{r.value} ({r.count.toLocaleString("en-US")})</option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Genre
          <select name="genre" defaultValue={filters.genre ?? ""} className={selectClass}>
            <option value="">All genres</option>
            {facets.genres.map((g) => (
              <option key={g.value} value={g.value}>{g.value} ({g.count.toLocaleString("en-US")})</option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Location
          <input name="location" defaultValue={filters.location ?? ""} placeholder="City, region, or country" className={selectClass} />
        </label>
        <label className={labelClass}>
          Has public link
          <select name="platform" defaultValue={filters.platform ?? ""} className={selectClass}>
            <option value="">Any platform</option>
            {facets.platforms.map((p) => (
              <option key={p.value} value={p.value}>{p.label} ({p.count.toLocaleString("en-US")})</option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Followers
          <select name="followers" defaultValue={filters.followers ?? ""} className={selectClass}>
            <option value="">Any followers</option>
            <option value="1k">1,000 plus</option>
            <option value="10k">10,000 plus</option>
            <option value="100k">100,000 plus</option>
            <option value="1m">1,000,000 plus</option>
          </select>
        </label>
        <label className={labelClass}>
          Listing status
          <select name="claimed" defaultValue={filters.claimed ?? ""} className={selectClass}>
            <option value="">Claimed and unclaimed</option>
            <option value="claimed">Claimed ({facets.claimed.toLocaleString("en-US")})</option>
            <option value="unclaimed">Unclaimed ({facets.unclaimed.toLocaleString("en-US")})</option>
          </select>
        </label>
        <label className={labelClass}>
          Sort
          <select name="sort" defaultValue={filters.sort} className={selectClass}>
            <option value="complete">Most complete first</option>
            <option value="name">Name A to Z</option>
            <option value="followers">Followers, high to low</option>
          </select>
        </label>
        <input type="hidden" name="view" value={filters.view} />
        <div className="flex items-end gap-3 sm:col-span-2 lg:col-span-4">
          <button type="submit" className="rounded-md bg-black px-5 py-2.5 text-sm font-bold text-[#FFCF00] hover:bg-[#141210]">
            Apply filters
          </button>
          <Link href={artistDirectoryHref({ sort: "complete", view: filters.view, page: 1 })} className="text-sm font-semibold text-brand hover:underline">
            Clear all
          </Link>
        </div>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft" aria-live="polite">
          {paged.total === 0
            ? "No artists match these filters."
            : `Showing ${first.toLocaleString("en-US")} to ${last.toLocaleString("en-US")} of ${paged.total.toLocaleString("en-US")} artists. Page ${paged.page} of ${paged.pageCount.toLocaleString("en-US")}.`}
        </p>
        <div className="flex rounded-full border border-line p-1 text-sm" role="group" aria-label="Directory view">
          <Link
            href={artistDirectoryHref(filters, { view: "grid" })}
            aria-current={filters.view === "grid" ? "page" : undefined}
            className={`rounded-full px-4 py-1.5 font-semibold ${filters.view === "grid" ? "bg-black text-[#FFCF00]" : "text-ink-soft hover:text-ink"}`}
          >
            Grid
          </Link>
          <Link
            href={artistDirectoryHref(filters, { view: "table" })}
            aria-current={filters.view === "table" ? "page" : undefined}
            className={`rounded-full px-4 py-1.5 font-semibold ${filters.view === "table" ? "bg-black text-[#FFCF00]" : "text-ink-soft hover:text-ink"}`}
          >
            Table
          </Link>
        </div>
      </div>

      {paged.profiles.length === 0 ? (
        <div className="mt-8 rounded-ap border border-dashed border-line bg-card p-10 text-center">
          <h2 className="font-display text-2xl font-bold text-ink">No artists match</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">
            Try a shorter name, clear a filter, or create your free artist page
            and appear here right away.
          </p>
          <Link href="/intake" className="mt-5 inline-block rounded-ap bg-[#CC0000] px-6 py-3 text-sm font-bold text-white">
            Create a free account
          </Link>
        </div>
      ) : filters.view === "grid" ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {paged.profiles.map((profile) => (
            <ArtistProfileCard key={profile.publicId} profile={profile} />
          ))}
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-[22px] border border-line bg-card">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-black text-[#FFCF00]">
                <th className="px-4 py-3 font-semibold">Artist</th>
                <th className="px-4 py-3 font-semibold">Location</th>
                <th className="px-4 py-3 font-semibold">Genres</th>
                <th className="px-4 py-3 font-semibold">Followers</th>
                <th className="px-4 py-3 font-semibold">Public links</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {paged.profiles.map((profile) => (
                <tr key={profile.publicId} className="border-b border-line/70 last:border-0 hover:bg-[#FFFCF4]">
                  <td className="px-4 py-3">
                    <Link href={profile.profileHref} className="flex items-center gap-3 font-semibold text-ink hover:text-brand">
                      {profile.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={profile.imageUrl} alt="" loading="lazy" className="h-10 w-10 rounded-full object-cover" />
                      ) : (
                        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black text-xs font-bold text-[#EAB300]">
                          {profile.initials}
                        </span>
                      )}
                      {profile.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{profile.location ?? (profile.followers ? `${profile.followers.toLocaleString("en-US")} followers` : profile.links.map((l) => l.label).join(", ") || (profile.claimed ? "Claimed" : "Artist listing"))}</td>
                  <td className="px-4 py-3 text-ink-soft">{profile.genres.join(", ") || "—"}</td>
                  <td className="px-4 py-3 text-ink-soft">{profile.followers ? profile.followers.toLocaleString("en-US") : "—"}</td>
                  <td className="px-4 py-3 text-ink-soft">{profile.links.map((l) => l.label).join(", ") || "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${profile.claimed ? "bg-[#EAB300] text-black" : "border border-line text-ink-soft"}`}>
                      {profile.claimed ? "Claimed" : "Unclaimed"}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Link href={profile.profileHref} className="font-semibold text-brand hover:underline">View</Link>
                    {!profile.claimed ? (
                      <>
                        {" · "}
                        <Link href={profile.claimHref} className="font-semibold text-[#CC0000] hover:underline">Claim this listing</Link>
                      </>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {paged.pageCount > 1 ? (
        <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="Artist directory pages">
          {paged.page > 1 ? (
            <Link className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-brand" href={artistDirectoryHref(filters, { page: paged.page - 1 })}>
              Previous
            </Link>
          ) : null}
          {pageNumbers.map((n) => (
            <Link
              key={n}
              href={artistDirectoryHref(filters, { page: n })}
              aria-current={n === paged.page ? "page" : undefined}
              className={`rounded-md px-4 py-2 text-sm font-semibold ${n === paged.page ? "bg-black text-[#FFCF00]" : "border border-line text-ink hover:border-brand"}`}
            >
              {n.toLocaleString("en-US")}
            </Link>
          ))}
          {paged.page < paged.pageCount ? (
            <Link className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-brand" href={artistDirectoryHref(filters, { page: paged.page + 1 })}>
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
