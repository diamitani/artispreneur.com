"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  CheckCircle,
  Play,
  Pause,
  SpeakerHigh,
  MagnifyingGlass,
  ArrowRight,
  Waveform,
  User,
  MusicNotes,
  MapPin,
  Sparkle,
} from "@phosphor-icons/react";
import { FEATURED_ARTISTS, FeaturedArtist } from "@/lib/artists-roster";

export default function ArtistsDirectoryClient() {
  const [search, setSearch] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("all");
  const [playingArtistId, setPlayingArtistId] = useState<string | null>(null);

  const genres = useMemo(() => {
    const list = Array.from(new Set(FEATURED_ARTISTS.map((a) => a.genre.split("/")[0].trim())));
    return ["all", ...list];
  }, []);

  const filteredArtists = useMemo(() => {
    return FEATURED_ARTISTS.filter((artist) => {
      const matchSearch =
        artist.name.toLowerCase().includes(search.toLowerCase()) ||
        artist.city.toLowerCase().includes(search.toLowerCase()) ||
        artist.genre.toLowerCase().includes(search.toLowerCase()) ||
        artist.bio.toLowerCase().includes(search.toLowerCase());
      const matchGenre =
        selectedGenre === "all" ||
        artist.genre.toLowerCase().includes(selectedGenre.toLowerCase());
      return matchSearch && matchGenre;
    });
  }, [search, selectedGenre]);

  const togglePlay = (id: string) => {
    setPlayingArtistId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header & Subnav */}
      <div className="flex flex-col justify-between gap-6 border-b border-line pb-8 md:flex-row md:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand">
            <Sparkle className="h-4 w-4" />
            <span>Sovereign Creator Roster</span>
          </div>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            Independent Artist Directory
          </h1>
          <p className="mt-2 max-w-2xl text-base text-ink-soft">
            Explore verified independent artists building 72-year catalogue wealth on Artispreneur.
            Discover original sounds, explore EPKs, and book verified talent directly.
          </p>
        </div>

        {/* Directory Switcher Tabs */}
        <div className="flex items-center rounded-ap border border-line bg-muted/60 p-1">
          <Link
            href="/artists"
            className="rounded-ap bg-card px-4 py-2 text-xs font-bold text-ink shadow-ap transition-colors"
          >
            Artist Roster
          </Link>
          <Link
            href="/directory"
            className="rounded-ap px-4 py-2 text-xs font-semibold text-ink-soft transition-colors hover:text-ink"
          >
            Industry Contacts (10,000+)
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <MagnifyingGlass className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input
            type="text"
            placeholder="Search artists by name, city, or style..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-ap border border-line bg-card py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
          />
        </div>

        {/* Genre Pills */}
        <div className="flex flex-wrap gap-1.5">
          {genres.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setSelectedGenre(g)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                selectedGenre === g
                  ? "bg-brand text-white shadow-ap"
                  : "border border-line bg-card text-ink-soft hover:border-brand hover:text-brand"
              }`}
            >
              {g === "all" ? "All Genres" : g}
            </button>
          ))}
        </div>
      </div>

      {/* Artist Grid */}
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredArtists.map((artist) => {
          const isPlaying = playingArtistId === artist.id;
          return (
            <article
              key={artist.id}
              className="group relative flex flex-col overflow-hidden rounded-ap border border-line bg-card p-6 shadow-ap transition-all duration-200 hover:-translate-y-1 hover:border-brand/60 hover:shadow-lg"
            >
              {/* Top Meta */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-display text-xl font-bold text-ink group-hover:text-brand">
                      {artist.name}
                    </h2>
                    {artist.verified && (
                      <span title="Verified Sovereign Artist">
                        <CheckCircle
                          className="h-4 w-4 text-brand"
                          weight="fill"
                        />
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-1 text-xs text-ink-soft">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{artist.city}</span>
                  </div>
                </div>

                <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-brand">
                  {artist.genre}
                </span>
              </div>

              {/* Bio snippet */}
              <p className="mt-3 text-xs leading-relaxed text-ink-soft line-clamp-2">
                {artist.bio}
              </p>

              {/* Streaming Stats Bar */}
              <div className="mt-4 flex items-center justify-between rounded-ap border border-line bg-muted/40 px-3 py-2 text-xs">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-ink-faint">Monthly Listeners</span>
                  <div className="font-bold text-ink">{artist.monthlyListeners}</div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase tracking-wider text-ink-faint">Growth</span>
                  <div className="font-semibold text-emerald-500">{artist.listenersDelta}</div>
                </div>
              </div>

              {/* Audio Preview Card */}
              <div className="mt-4 rounded-ap border border-line bg-card p-3">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => togglePlay(artist.id)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-transform hover:scale-105"
                    aria-label={isPlaying ? "Pause preview" : "Play preview"}
                  >
                    {isPlaying ? <Pause className="h-4 w-4" weight="fill" /> : <Play className="h-4 w-4 ml-0.5" weight="fill" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-semibold text-ink">
                        {artist.featuredTrack.title}
                      </span>
                      <span className="text-[11px] text-ink-faint">
                        {artist.featuredTrack.duration}
                      </span>
                    </div>

                    {/* Simulated Waveform Bar */}
                    <div className="mt-1.5 flex h-4 items-center gap-0.5">
                      {[12, 28, 45, 80, 55, 30, 65, 90, 70, 40, 20, 50, 75, 95, 60, 35, 25, 60, 85, 40].map(
                        (height, i) => (
                          <div
                            key={i}
                            className={`w-1 rounded-full transition-all duration-300 ${
                              isPlaying ? "bg-brand" : "bg-ink-faint/30"
                            }`}
                            style={{
                              height: isPlaying ? `${Math.max(20, (height * Math.random()) + 20)}%` : `${height}%`,
                            }}
                          />
                        )
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 flex items-center justify-between border-t border-line/60 pt-4">
                <Link
                  href={`/artists/${artist.slug}`}
                  className="flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                >
                  <span>View Public EPK</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>

                <a
                  href={`mailto:${artist.bookingEmail}?subject=Booking Inquiry for ${artist.name}`}
                  className="rounded-ap border border-line bg-muted/60 px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
                >
                  Book Artist
                </a>
              </div>
            </article>
          );
        })}
      </div>

      {/* Community Invite Footer Banner */}
      <div className="mt-16 rounded-ap border border-brand/30 bg-brand/5 p-8 text-center sm:p-12">
        <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
          Are you an independent artist?
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
          Claim your verified sovereign artist profile, build an executive EPK, and unlock AI agents
          that pitch venues, manage split sheets, and collect 100% of your PRO royalties.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <Link
            href="/intake"
            className="rounded-ap bg-brand px-6 py-3 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
          >
            Start Free Artist Intake
          </Link>
          <Link
            href="/signup"
            className="rounded-ap border border-line bg-card px-6 py-3 text-sm font-semibold text-ink shadow-ap transition-colors hover:border-brand"
          >
            Create Artist Account
          </Link>
        </div>
      </div>
    </div>
  );
}
