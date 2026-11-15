import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { DirectoryHero } from "@/components/directory/DirectoryHero";
import {
  PLAYBUILD_PLAYLISTS,
  PLAYBUILD_GENRES,
} from "@/data/playbuild-playlists";
import { absoluteUrl } from "@/lib/seo/site";
import { PlaybuildClient } from "./PlaybuildClient";

export const metadata = {
  title: "Playbuild: Spotify playlists for independent artists",
  description: `${PLAYBUILD_PLAYLISTS.length} Spotify playlists for independent artists, filterable by genre. Free — no account needed.`,
  alternates: { canonical: absoluteUrl("/playbuild") },
};

/** Playbuild — playlists & submissions section. Free for everyone, no account. */
export default function PlaybuildPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Playbuild — Spotify playlists for independent artists",
          url: absoluteUrl("/playbuild"),
          description: `${PLAYBUILD_PLAYLISTS.length} Spotify playlists for independent artists. Filter by genre; free, no account needed.`,
        }}
      />
      <div className="mx-auto max-w-7xl space-y-5 px-4 py-10 sm:px-6 sm:py-14">
        <DirectoryHero
          eyebrow="Playbuild · playlists & submissions"
          title="Spotify playlists for your next release."
          sub={`${PLAYBUILD_PLAYLISTS.length} collaborative Spotify playlists for independent artists. No pitch, no gatekeeper: open a playlist on Spotify and add your track. Every link is free — no account needed.`}
          stats={[
            { label: "Playlists", value: String(PLAYBUILD_PLAYLISTS.length) },
            { label: "Genres", value: String(PLAYBUILD_GENRES.length) },
            { label: "Cost", value: "Free", hint: "Every playlist, no account" },
            { label: "Sign-up", value: "None", hint: "Just links" },
          ]}
          action={
            <Link
              href="/directory"
              className="inline-flex items-center rounded-lg bg-gold px-4 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-white"
            >
              Find curators in the Directory →
            </Link>
          }
        />
        <p className="max-w-3xl text-sm leading-relaxed text-ink-soft">
          Play it smart: add the track that fits each playlist&apos;s mood, not
          your whole catalog, and never pay anyone who guarantees placement.
        </p>
        <PlaybuildClient playlists={PLAYBUILD_PLAYLISTS} genres={PLAYBUILD_GENRES} />
      </div>
    </>
  );
}
