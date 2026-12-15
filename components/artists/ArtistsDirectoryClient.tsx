"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle, MagnifyingGlass, MapPin, Sparkle, UserCircle } from "@phosphor-icons/react";
import type { ArtistListing } from "@/lib/artist-listing-shared";

/** First genre word ("R&B / Soul" -> "R&B") so the filter pills stay short. */
function primaryGenre(genre: string): string {
  return genre.split(/[\/,]/)[0].trim();
}

export default function ArtistsDirectoryClient({ artists }: { artists: ArtistListing[] }) {
  const [search, setSearch] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("all");
  const [visibleCount, setVisibleCount] = useState(24);

  const genres = useMemo(() => {
    const list = Array.from(new Set(artists.map((a) => primaryGenre(a.genre)).filter(Boolean))).sort((a, b) => a.localeCompare(b));
    return ["all", ...list.slice(0, 12)];
  }, [artists]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return artists.filter((artist) => {
      const matchSearch = !q || [artist.name, artist.city, artist.genre, artist.bio].some((value) => value.toLowerCase().includes(q));
      const matchGenre = selectedGenre === "all" || primaryGenre(artist.genre).toLowerCase() === selectedGenre.toLowerCase();
      return matchSearch && matchGenre;
    });
  }, [artists, search, selectedGenre]);

  useEffect(() => {
    setVisibleCount(24);
  }, [search, selectedGenre]);

  const visibleArtists = filtered.slice(0, visibleCount);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <section className="overflow-hidden rounded-[28px] border border-line bg-card shadow-ap" aria-labelledby="artists-title">
        <div className="relative overflow-hidden bg-gradient-to-br from-brand-deep via-brand to-[#d9a441] px-6 py-9 text-white sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_15%_20%,white_0,transparent_28%),radial-gradient(circle_at_88%_82%,white_0,transparent_26%)]" />
          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-white/80">
                <Sparkle className="h-4 w-4" weight="fill" /> Artist community
              </p>
              <h1 id="artists-title" className="mt-3 font-display text-4xl font-bold leading-[.96] tracking-tight sm:text-5xl">Discover artists. Find your people.</h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
                Public, claimable artist pages for listeners, bookers, collaborators, and the artists who run them.
              </p>
            </div>
            <div className="flex w-fit items-center rounded-full border border-white/25 bg-black/10 p-1 text-sm backdrop-blur-sm">
              <Link href="/artists" className="rounded-full bg-white px-4 py-2 font-bold text-brand shadow-sm">Artists</Link>
              <Link href="/directory" className="rounded-full px-4 py-2 font-semibold text-white/90 transition hover:bg-white/10">Industry contacts</Link>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-line bg-[#fcfbf8] p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <MagnifyingGlass className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
            <input
              type="text"
              placeholder="Search artists, cities, or genres..."
              aria-label="Search artists"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-full border border-line bg-white py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
            />
          </div>
          {genres.length > 1 ? (
            <div className="flex flex-wrap gap-1.5">
              {genres.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSelectedGenre(g)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    selectedGenre === g ? "bg-brand text-white shadow-ap" : "border border-line bg-white text-ink-soft hover:border-brand hover:text-brand"
                  }`}
                >
                  {g === "all" ? "All artists" : g}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      {artists.length > 0 ? (
        <>
          {filtered.length === 0 ? (
            <p className="mt-10 rounded-ap border border-line bg-card p-8 text-center text-sm text-ink-soft">No artists match that search.</p>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {visibleArtists.map((artist) => (
                <article key={artist.id} className="group overflow-hidden rounded-[22px] border border-line bg-card shadow-ap transition-all duration-200 hover:-translate-y-1 hover:border-brand/60 hover:shadow-lg">
                  <Link href={`/artists/${artist.slug}`} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2">
                    <div className="relative h-28 overflow-hidden bg-gradient-to-br from-brand-deep via-brand to-gold">
                      {artist.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- artist-provided public URL
                        <img src={artist.imageUrl} alt="" className="h-full w-full object-cover opacity-80 transition duration-300 group-hover:scale-105" referrerPolicy="no-referrer" />
                      ) : null}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" />
                      <span className="absolute bottom-3 right-4 rounded-full bg-black/30 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">{primaryGenre(artist.genre) || "Artist"}</span>
                    </div>
                    <div className="relative px-5 pb-5">
                      <div className="-mt-9 flex items-end justify-between gap-3">
                        {artist.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element -- artist-provided public URL
                          <img src={artist.imageUrl} alt={`${artist.name} profile`} className="h-[72px] w-[72px] rounded-2xl border-4 border-card bg-muted object-cover shadow-ap" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="grid h-[72px] w-[72px] place-items-center rounded-2xl border-4 border-card bg-muted text-brand shadow-ap" aria-hidden="true"><UserCircle className="h-10 w-10" weight="fill" /></div>
                        )}
                        {artist.status === "claimed" ? <span className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><CheckCircle className="h-4 w-4" weight="fill" /> Claimed</span> : null}
                      </div>
                      <h2 className="mt-4 font-display text-2xl font-bold text-ink transition-colors group-hover:text-brand">{artist.name}</h2>
                      {artist.city ? <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-ink-soft"><MapPin className="h-3.5 w-3.5" />{artist.city}</p> : null}
                      <p className="mt-3 min-h-[3rem] line-clamp-2 text-sm leading-relaxed text-ink-soft">{artist.bio || `Visit ${artist.name}'s public artist page.`}</p>
                    </div>
                  </Link>
                  <div className="flex items-center justify-between border-t border-line/70 px-5 py-3 text-xs">
                    {artist.status === "claimed" ? (
                      <span className="font-semibold text-ink-soft">Artist-managed page</span>
                    ) : (
                      <span className="font-semibold text-gold-ink">Is this you? Claim it</span>
                    )}
                    <Link href={`/artists/${artist.slug}`} className="inline-flex items-center gap-1 font-bold text-brand hover:underline">View profile<ArrowRight className="h-3.5 w-3.5" /></Link>
                  </div>
                </article>
              ))}
            </div>
          )}
          {filtered.length > visibleCount ? (
            <div className="mt-8 text-center">
              <button type="button" onClick={() => setVisibleCount((count) => count + 24)} className="rounded-ap border border-line bg-card px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand">
                Show 24 more artists
              </button>
              <p className="mt-2 text-xs text-ink-faint">Showing {visibleArtists.length.toLocaleString()} of {filtered.length.toLocaleString()} artists</p>
            </div>
          ) : filtered.length > 24 ? <p className="mt-8 text-center text-xs text-ink-faint">Showing all {filtered.length.toLocaleString()} matching artists</p> : null}
        </>
      ) : (
        <div className="mt-10 rounded-ap border border-dashed border-line bg-card p-10 text-center">
          <h2 className="font-display text-2xl font-bold text-ink">No artists listed yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">Be the first. Create your free artist page and it shows up here right away.</p>
        </div>
      )}

      <div className="mt-16 rounded-[28px] border border-brand/30 bg-brand/5 p-8 text-center sm:p-12">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Own your presence</p>
        <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">Are you an independent artist?</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
          Create your page, or find yourself in the list above and claim it. Sign up once, then manage every public detail from your workspace.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <Link href="/intake" className="rounded-ap bg-brand px-6 py-3 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep">Create or claim your profile</Link>
          <Link href="/artists" className="rounded-ap border border-line bg-card px-6 py-3 text-sm font-semibold text-ink shadow-ap transition-colors hover:border-brand">Find my listing</Link>
        </div>
      </div>
    </div>
  );
}
