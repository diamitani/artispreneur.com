import type { Metadata } from "next";
import UnifiedArtistsDirectory from "@/components/artists/UnifiedArtistsDirectory";
import { SEED_PROFILES } from "@/components/profile/showcase-seed";
import { listPublicArtists } from "@/lib/artist-listings";
import { ARTIST_DIRECTORY_LISTED } from "@/lib/artist-directory-flag";
import {
  artistDirectoryFacets,
  artistInitials,
  filterArtistProfiles,
  mergeArtistProfiles,
  paginateProfiles,
  parseArtistDirectoryParams,
  toPublicArtistProfile,
  type PublicArtistProfile,
} from "@/lib/talent-index/artist-directory";
import { listArtistEntities, TalentIndexUnavailable } from "@/lib/talent-index/server";
import { DEFAULT_OG_IMAGE, SITE_NAME, absoluteUrl } from "@/lib/seo/site";

const TITLE = "Independent Artist Directory";
const DESCRIPTION =
  "One directory of independent artists: claimed artist pages and Music Talent Index listings together. Search, filter, and claim your listing.";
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

function listingToProfile(listing: {
  id: string;
  slug: string;
  name: string;
  genre: string;
  city: string;
  imageUrl: string;
  websiteUrl: string;
  links: Record<string, string | undefined>;
  status: string;
}): PublicArtistProfile {
  const links = [
    ...(listing.websiteUrl
      ? [{ scheme: "website", label: "Website", url: listing.websiteUrl }]
      : []),
    ...Object.entries(listing.links)
      .filter(([, url]) => Boolean(url))
      .map(([scheme, url]) => ({
        scheme,
        label: scheme.charAt(0).toUpperCase() + scheme.slice(1),
        url: url as string,
      })),
  ];
  return {
    publicId: `listing-${listing.slug}`,
    name: listing.name,
    initials: artistInitials(listing.name),
    imageUrl: listing.imageUrl || null,
    location: listing.city || null,
    roles: ["artist"],
    genres: listing.genre ? [listing.genre] : [],
    followers: null,
    links,
    claimed: listing.status === "claimed",
    claimHref: `/artists/${listing.slug}#claim`,
    profileHref: `/artists/${listing.slug}`,
  };
}

export default async function ArtistsPage({
  searchParams,
}: {
  searchParams?: Record<string, string | undefined>;
}) {
  const filters = parseArtistDirectoryParams(searchParams ?? {});

  // Claimed artist pages plus seed showcase profiles, as equals in the
  // same list. A real claimed row always wins over its seed.
  const dbArtists = await listPublicArtists().catch(() => []);
  const claimedSlugs = new Set(dbArtists.map((a) => a.slug));
  const seedByListingId = new Map<string, (typeof SEED_PROFILES)[string]>();
  for (const seed of Object.values(SEED_PROFILES)) {
    const existing = seedByListingId.get(seed.listing.id);
    if (!existing || seed.listing.slug === seed.extras.epkSlug) {
      seedByListingId.set(seed.listing.id, seed);
    }
  }
  const seedArtists = Array.from(seedByListingId.values())
    .map((seed) => seed.listing)
    .filter((listing) => listing.isPublished && !claimedSlugs.has(listing.slug));
  const claimedProfiles = [...dbArtists, ...seedArtists].map(listingToProfile);

  let indexProfiles: PublicArtistProfile[] = [];
  let unavailable = false;
  try {
    const entities = await listArtistEntities();
    indexProfiles = entities.map(toPublicArtistProfile);
  } catch (error) {
    if (error instanceof TalentIndexUnavailable) unavailable = true;
    else throw error;
  }

  const all = mergeArtistProfiles(indexProfiles, claimedProfiles);
  const facets = artistDirectoryFacets(all);
  const filtered = filterArtistProfiles(all, filters);
  const paged = paginateProfiles(filtered, filters.page, 48);

  return (
    <>
      <UnifiedArtistsDirectory
        filters={filters}
        paged={paged}
        facets={facets}
        directoryTotal={all.length}
      />
      {unavailable ? (
        <p className="mx-auto max-w-7xl px-4 pb-14 text-sm text-ink-soft sm:px-6 lg:px-8">
          Talent Index listings are temporarily unavailable. Claimed artist
          pages above are live. No sample artists are shown as real.
        </p>
      ) : null}
    </>
  );
}
