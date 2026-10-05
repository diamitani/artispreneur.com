import type { Metadata } from "next";
import ArtistsDirectoryClient from "@/components/artists/ArtistsDirectoryClient";
import { listPublicArtists } from "@/lib/artist-listings";
import { ARTIST_DIRECTORY_LISTED } from "@/lib/artist-directory-flag";

export const metadata: Metadata = {
  title: "Independent Artist Directory",
  description: "Discover independent artists on Artispreneur. View their pages, listen, and get in touch — or claim your own.",
  robots: ARTIST_DIRECTORY_LISTED ? undefined : { index: false, follow: false },
};

// New artists must show up the moment they save, so never serve a cached copy.
export const dynamic = "force-dynamic";

export default async function ArtistsPage() {
  const artists = await listPublicArtists();
  return <ArtistsDirectoryClient artists={artists} />;
}
