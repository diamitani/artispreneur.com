import type { Metadata } from "next";
import { getArtistBySlug, FEATURED_ARTISTS } from "@/lib/artists-roster";
import ArtistPublicProfile from "@/components/epk/ArtistPublicProfile";

type Props = {
  params: { slug: string };
};

export function generateStaticParams() {
  return FEATURED_ARTISTS.map((artist) => ({
    slug: artist.slug,
  }));
}

export function generateMetadata({ params }: Props): Metadata {
  const artist = getArtistBySlug(params.slug);
  if (!artist) {
    return { title: "Artist Profile — Artispreneur" };
  }
  return {
    title: `${artist.name} (${artist.genre}) — Official EPK & Artist Profile`,
    description: `${artist.bio} · ${artist.monthlyListeners} monthly listeners · Verified Artispreneur Sovereign Creator.`,
  };
}

export default function ArtistPage({ params }: Props) {
  const artist = getArtistBySlug(params.slug);
  if (!artist) {
    return (
      <ArtistPublicProfile
        name={decodeURIComponent(params.slug).replace(/-/g, " ")}
        genre="Independent Artist"
        city="United States"
        bio="Verified independent creator building sovereign catalogue wealth on Artispreneur."
        monthlyListeners="24.8K"
        listenersDelta="+18%"
        verified={true}
      />
    );
  }

  return (
    <ArtistPublicProfile
      name={artist.name}
      genre={artist.genre}
      city={artist.city}
      bio={artist.bio}
      monthlyListeners={artist.monthlyListeners}
      listenersDelta={artist.listenersDelta}
      verified={artist.verified}
      featuredTrack={artist.featuredTrack}
    />
  );
}
