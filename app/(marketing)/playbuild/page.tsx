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
  PLAYBUILD_VERIFIED_AT,
  PLAYBUILD_DEAD_COUNT,
  PLAYBUILD_SOURCE_ROWS,
} from "@/data/playbuild-playlists";
import { absoluteUrl } from "@/lib/seo/site";
import { PlaybuildClient } from "./PlaybuildClient";

export const metadata = {
  title: `Playbuild: ${PLAYBUILD_PLAYLISTS.length} verified Spotify playlists for independent artists`,
  description: `A live-checked list of ${PLAYBUILD_PLAYLISTS.length} Spotify playlists for independent artists, filterable by genre. Browse 5 free; sign up to unlock the full list.`,
  alternates: { canonical: absoluteUrl("/playbuild") },
};

const VERIFIED_LABEL = new Date(`${PLAYBUILD_VERIFIED_AT}T00:00:00`).toLocaleDateString(
  "en-US",
  { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" },
);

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
          name: "Playbuild — verified Spotify playlists for independent artists",
          url: absoluteUrl("/playbuild"),
          description: `${PLAYBUILD_PLAYLISTS.length} Spotify playlists, each checked live on ${VERIFIED_LABEL}. Filter by genre; free accounts unlock the full list.`,
        }}
      />
      <div className="mx-auto max-w-7xl space-y-5 px-4 py-10 sm:px-6 sm:py-14">
        <DirectoryHero
          eyebrow="Playbuild · playlists & submissions"
          title="Spotify playlists that are still alive — checked link by link."
          sub={`${PLAYBUILD_PLAYLISTS.length} playlists, every one verified live on ${VERIFIED_LABEL}. Filter by genre, open the playlist on Spotify, and follow the curator's own submission rules. ${
            signedIn
              ? "Your account unlocks the full list."
              : "Browse 5 free — sign up to unlock the full list."
          }`}
          stats={[
            { label: "Playlists verified live", value: String(PLAYBUILD_PLAYLISTS.length) },
            { label: "Genre tags", value: String(PLAYBUILD_GENRES.length) },
            { label: "Dead links removed", value: String(PLAYBUILD_DEAD_COUNT), hint: `of ${PLAYBUILD_SOURCE_ROWS} source rows` },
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
          Honest fine print: we verified that every playlist below still exists
          on Spotify on {VERIFIED_LABEL}. Whether a playlist is collaborative,
          how its curator takes submissions, and how many followers it has all
          live on the playlist&apos;s own page — check them before you pitch,
          and never pay a curator who guarantees placement.
        </p>
        <PlaybuildClient playlists={PLAYBUILD_PLAYLISTS} genres={PLAYBUILD_GENRES} signedIn={signedIn} />
      </div>
    </>
  );
}
