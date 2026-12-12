"use client";

import { useMemo, useState } from "react";
import type { PlaybuildPlaylist } from "@/data/playbuild-playlists";

export function PlaybuildClient({
  playlists,
  genres,
}: {
  playlists: PlaybuildPlaylist[];
  genres: string[];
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

  const visible = filtered;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input data-clarity-mask="true"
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
              {p.description && (
                <span className="mt-1 block text-sm font-normal text-ink-faint">
                  {p.description}
                </span>
              )}
              <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-xs font-semibold text-brand">
                  Open on Spotify ↗
                </span>
                {p.collaborative === true && (
                  <span className="text-xs font-semibold text-ink">
                    Collaborative — add your track on Spotify
                  </span>
                )}
                {typeof p.followers === "number" && (
                  <span className="text-xs text-ink-faint">
                    {p.followers.toLocaleString("en-US")} followers
                  </span>
                )}
              </span>
            </a>
          </li>
        ))}
      </ul>
      {visible.length === 0 && (
        <p className="rounded-ap border border-line bg-elevated p-6 text-center text-sm text-ink-soft">
          No playlists match that filter. Clear the search or pick another genre.
        </p>
      )}
    </section>
  );
}
