/**
 * WS11 seed profiles: typed fallback records for public artist pages.
 *
 * Why this exists: /artists/<slug> renders from artist_listings rows
 * (migration 022), so a profile with no database row cannot render at
 * all. The page route checks the database first and falls back to this
 * file, which lets the showcase profile render with zero required env
 * or database. When a real claimed artist_listings row exists for the
 * same slug, the database row wins and this record is ignored.
 *
 * Facts rule: every field below comes from the codebase or the sprint
 * brief. No listener counts, no play counts, no invented stats.
 *
 * Patrick Diamitani record sources:
 * - Name: Patrick Diamitani (sprint brief; EPK intake legalName in
 *   content/epk/pat-dia/intake.json).
 * - SoundCloud handle "diamitani": content/epk/pat-dia/intake.json
 *   soundcloudLink is https://soundcloud.com/diamitani.
 * - YouTube @iampatd: sprint brief (his working channel handle).
 * - Track "In The End" from the project "12!30 — A Visual Album",
 *   produced and written by him: sprint brief.
 * - Producer and songwriter subtypes: the track credit above, and
 *   artistType ["Producer", "Songwriter"] in the EPK intake.
 * - EPK: /epk/pat-dia is a live public EPK slug (lib/epk/public-epks).
 */
import type { ArtistListing } from "../../lib/artist-listing-shared";
import {
  buildProfileView,
  type ArtistProfileView,
  type ProfileExtras,
} from "./profile-model";

interface SeedProfile {
  listing: ArtistListing;
  extras: ProfileExtras;
}

const PATRICK_DIAMITANI: SeedProfile = {
  listing: {
    id: "seed-patrick-diamitani",
    slug: "patrick-diamitani",
    name: "Patrick Diamitani",
    genre: "",
    city: "",
    bio: "Patrick Diamitani is a producer and songwriter. His project 12!30 — A Visual Album includes In The End, a song he produced and wrote.",
    imageUrl: "",
    websiteUrl: "",
    bookingEmail: "",
    links: {
      soundcloud: "https://soundcloud.com/diamitani",
      youtube: "https://www.youtube.com/@iampatd",
    },
    status: "claimed",
    isPublished: true,
  },
  extras: {
    artistKind: "musician",
    musicSubtypes: ["recording_artist", "songwriter", "producer"],
    tracks: [
      {
        title: "In The End",
        project: "12!30 — A Visual Album",
        credit: "Produced and written by Patrick Diamitani",
        source: "Artist supplied catalog fact, sprint brief 2026-10-23",
      },
    ],
    epkSlug: "pat-dia",
    metrics: [],
  },
};

/**
 * Patrick's public handle is pat-dia (the same slug as his public EPK,
 * and the vanity address he asked for: /@pat-dia). The seed answers to
 * it with the handle as the profile slug; the full-name slug keeps
 * working underneath. A real claimed row for either slug always wins
 * over the seed (see loadView in the profile route).
 */
const PATRICK_HANDLE: SeedProfile = {
  listing: { ...PATRICK_DIAMITANI.listing, slug: "pat-dia" },
  extras: PATRICK_DIAMITANI.extras,
};

export const SEED_PROFILES: Record<string, SeedProfile> = {
  [PATRICK_DIAMITANI.listing.slug]: PATRICK_DIAMITANI,
  [PATRICK_HANDLE.listing.slug]: PATRICK_HANDLE,
};

export function getSeedProfile(slug: string): ArtistProfileView | null {
  const seed = SEED_PROFILES[slug];
  if (!seed) return null;
  return buildProfileView(seed.listing, seed.extras);
}

export function seedSlugs(): string[] {
  return Object.keys(SEED_PROFILES);
}
