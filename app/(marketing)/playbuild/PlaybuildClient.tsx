"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { PlaybuildPlaylist } from "@/data/playbuild-playlists";

const FREE_PREVIEW_COUNT = 5;

export function PlaybuildClient({
  playlists,
  genres,
  signedIn,
}: {
  playlists: PlaybuildPlaylist[];
  genres: string[];
  signedIn: boolean;
}) {
  const [genre, setGenre] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return playlists.filter((p) => {
      if (genre && !p.genres.includes(genre)) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [playlists, genre, query]);

  const visible = signedIn ? filtered : filtered.slice(0, FREE_PREVIEW_COUNT);
  const lockedCount = signedIn ? 0 : Math.max(0, filtered.length - FREE_PREVIEW_COUNT);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search playlists by name…"
          className="w-full rounded-lg border border-line bg-elevated px-4 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none sm:max-w-xs"
        />
        <p className="text-sm text-ink-faint">
          {filtered.length} playlist{filtered.length === 1 ? "" : "s"}
          {genre ? ` tagged ${genre}` : ""}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setGenre(null)}
          className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
            genre === null
              ? "border-brand bg-brand text-white"
              : "border-line bg-elevated text-ink-soft hover:border-brand"
          }`}
        >
          All genres
        </button>
        {genres.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGenre(genre === g ? null : g)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
              genre === g
                ? "border-brand bg-brand text-white"
                : "border-line bg-elevated text-ink-soft hover:border-brand"
            }`}
          >
            {g}
          </button>
        ))}
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((p) => (
          <li key={p.url}>
            <a
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-ap border border-line bg-elevated p-4 transition hover:border-brand"
            >
              <span className="font-medium text-ink">{p.name}</span>
              <span className="mt-1 block text-sm font-normal text-ink-soft">
                {p.genres.join(" · ") || "Untagged"}
              </span>
              <span className="mt-2 inline-block text-xs font-semibold text-brand">
                Open on Spotify ↗
              </span>
            </a>
          </li>
        ))}
        {lockedCount > 0 && (
          <li>
            <Link
              href="/signup?next=/playbuild"
              className="flex h-full min-h-[7rem] flex-col items-center justify-center rounded-ap border border-dashed border-line bg-elevated/60 p-4 text-center transition hover:border-brand"
            >
              <span className="font-medium text-ink">
                {lockedCount} more playlist{lockedCount === 1 ? "" : "s"} locked
              </span>
              <span className="mt-1 text-sm text-ink-soft">
                Free account unlocks the full list
              </span>
              <span className="mt-2 inline-block rounded-lg bg-gold px-3 py-1.5 text-xs font-bold text-ink">
                Sign up free →
              </span>
            </Link>
          </li>
        )}
      </ul>
      {visible.length === 0 && lockedCount === 0 && (
        <p className="rounded-ap border border-line bg-elevated p-6 text-center text-sm text-ink-soft">
          No playlists match that filter. Clear the search or pick another genre.
        </p>
      )}
    </section>
  );
}
