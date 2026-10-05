import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { getArtistBySlug, userOwnsSlug } from "@/lib/artist-listings";
import ArtistListingProfile from "@/components/artists/ArtistListingProfile";
import { ARTIST_DIRECTORY_LISTED } from "@/lib/artist-directory-flag";

type Props = { params: { slug: string } };

// Reads the signed-in viewer (to show "Edit profile" to the owner), so render per request.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const artist = await getArtistBySlug(params.slug);
  if (!artist) return { title: "Artist not found", robots: { index: false } };
  const bits = [artist.genre, artist.city].filter(Boolean).join(" · ");
  return {
    title: `${artist.name}${bits ? ` — ${bits}` : ""}`,
    description: artist.bio ? artist.bio.slice(0, 160) : `${artist.name} on Artispreneur.`,
    robots: ARTIST_DIRECTORY_LISTED ? undefined : { index: false, follow: false },
  };
}

export default async function ArtistProfilePage({ params }: Props) {
  const viewer = isSupabaseConfigured() ? await getRequestUser() : null;
  const artist = await getArtistBySlug(params.slug, viewer?.id);
  if (!artist) notFound();

  const isOwner = viewer ? await userOwnsSlug(viewer.id, artist.slug) : false;
  return <ArtistListingProfile artist={artist} signedIn={Boolean(viewer)} isOwner={isOwner} />;
}
