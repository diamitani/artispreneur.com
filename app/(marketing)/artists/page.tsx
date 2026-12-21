import type { Metadata } from "next";
import ArtistsDirectoryClient from "@/components/artists/ArtistsDirectoryClient";
import TalentArtistDirectory from "@/components/artists/TalentArtistDirectory";
import { SEED_PROFILES } from "@/components/profile/showcase-seed";
import { listPublicArtists } from "@/lib/artist-listings";
import { ARTIST_DIRECTORY_LISTED } from "@/lib/artist-directory-flag";
import { DEFAULT_OG_IMAGE, SITE_NAME, absoluteUrl } from "@/lib/seo/site";

const TITLE = "Independent Artist Directory";
const DESCRIPTION =
  "Discover independent artists on Artispreneur. View their pages, listen, and get in touch — or claim your own.";
const CANONICAL = absoluteUrl("/artists");

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  robots: ARTIST_DIRECTORY_LISTED ? undefined : { index: false, follow: false },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
    url: CANONICAL,
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [DEFAULT_OG_IMAGE.url],
  },
};

// New artists must show up the moment they save, so never serve a cached copy.
export const dynamic = "force-dynamic";

export default async function ArtistsPage({ searchParams }: { searchParams?: Record<string, string | undefined> }) {
  const dbArtists = await listPublicArtists();
  // Seed showcase profiles join the directory under the same rule the
  // profile route uses: a real claimed row for the slug always wins, so
  // seeds only fill slugs the database does not have yet. Records that
  // share one underlying listing (the handle and the full-name slug)
  // appear once, under the public handle.
  const claimed = new Set(dbArtists.map((a) => a.slug));
  const seedByListingId = new Map<string, (typeof SEED_PROFILES)[string]>();
  for (const seed of Object.values(SEED_PROFILES)) {
    const existing = seedByListingId.get(seed.listing.id);
    if (!existing || seed.listing.slug === seed.extras.epkSlug) {
      seedByListingId.set(seed.listing.id, seed);
    }
  }
  const seedArtists = Array.from(seedByListingId.values())
    .map((seed) => seed.listing)
    .filter((listing) => listing.isPublished && !claimed.has(listing.slug));
  const artists = [...dbArtists, ...seedArtists].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  return (
    <>
      <ArtistsDirectoryClient artists={artists} />
      <TalentArtistDirectory
        q={searchParams?.index_q || undefined}
        page={Math.max(1, Number(searchParams?.index_page ?? 1) || 1)}
      />
    </>
  );
}
