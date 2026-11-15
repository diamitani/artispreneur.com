import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { DirectoryHero } from "@/components/directory/DirectoryHero";
import {
  createServerAuthClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import {
  PLAYBUILD_PLAYLISTS,
  PLAYBUILD_GENRES,
} from "@/data/playbuild-playlists";
import { absoluteUrl } from "@/lib/seo/site";
import { PlaybuildClient } from "./PlaybuildClient";

export const metadata = {
  title: "Playbuild: Spotify playlists for independent artists",
  description: `${PLAYBUILD_PLAYLISTS.length} Spotify playlists for independent artists, filterable by genre. Browse 5 free; sign up to unlock the full list.`,
  alternates: { canonical: absoluteUrl("/playbuild") },
};

/** Playbuild — playlists & submissions section. Public preview of 5; full list for signed-in artists. */
export default async function PlaybuildPage() {
  let signedIn = false;
  if (isSupabaseConfigured()) {
    try {
      const auth = createServerAuthClient();
      const {
        data: { user },
      } = await auth.auth.getUser();
      signedIn = Boolean(user);
    } catch {
      signedIn = false;
    }
  }

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Playbuild — Spotify playlists for independent artists",
          url: absoluteUrl("/playbuild"),
          description: `${PLAYBUILD_PLAYLISTS.length} Spotify playlists for independent artists. Filter by genre; a free account unlocks the full list.`,
        }}
      />
      <div className="mx-auto max-w-7xl space-y-5 px-4 py-10 sm:px-6 sm:py-14">
        <DirectoryHero
          eyebrow="Playbuild · playlists & submissions"
          title="Spotify playlists for your next release."
          sub={`${PLAYBUILD_PLAYLISTS.length} playlists for independent artists. Pick your genre, open the playlist on Spotify, and follow the curator's own submission rules. ${
            signedIn
              ? "Your account unlocks the full list."
              : "Browse 5 free — sign up to unlock the full list."
          }`}
          stats={[
            { label: "Playlists", value: String(PLAYBUILD_PLAYLISTS.length) },
            { label: "Genres", value: String(PLAYBUILD_GENRES.length) },
            { label: "Cost", value: "Free", hint: "Full list with a free account" },
            {
              label: "Your access",
              value: signedIn ? "Full" : "Preview",
              hint: signedIn ? "All playlists unlocked" : "First 5 playlists",
            },
          ]}
          action={
            signedIn ? (
              <Link
                href="/directory"
                className="inline-flex items-center rounded-lg bg-gold px-4 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-white"
              >
                Find curators in the Directory →
              </Link>
            ) : (
              <Link
                href="/signup?next=/playbuild"
                className="inline-flex items-center rounded-lg bg-gold px-4 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-white"
              >
                Sign up free for the full list →
              </Link>
            )
          }
        />
        <p className="max-w-3xl text-sm leading-relaxed text-ink-soft">
          Pitch smart: read a playlist&apos;s recent adds before you submit so
          your track fits the mood, and never pay a curator who guarantees
          placement.
        </p>
        <PlaybuildClient playlists={PLAYBUILD_PLAYLISTS} genres={PLAYBUILD_GENRES} signedIn={signedIn} />
      </div>
    </>
  );
}
