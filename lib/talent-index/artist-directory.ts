/**
 * Artist directory projection for Talent Index artist entities.
 * Public-safe only: name, category/roles, location, public links, stats,
 * and a verified image URL when the source actually provides one.
 * Private contact values never enter this shape.
 */
import type { PublicTalentEntity } from "./types";

export interface PublicArtistLink {
  scheme: string;
  label: string;
  url: string;
}

export interface PublicArtistProfile {
  publicId: string;
  name: string;
  initials: string;
  imageUrl: string | null;
  location: string | null;
  roles: string[];
  genres: string[];
  followers: number | null;
  links: PublicArtistLink[];
  claimed: boolean;
  claimHref: string;
  profileHref: string;
}

const LINK_LABELS: Record<string, string> = {
  website: "Website",
  soundcloud: "SoundCloud",
  instagram: "Instagram",
  spotify: "Spotify",
  youtube: "YouTube",
  facebook: "Facebook",
  twitter: "X",
};

const IMAGE_URL = /^https?:\/\/[^\s]+\.(?:jpg|jpeg|png|webp|gif)(?:\?[^\s]*)?$/i;

/** Only a direct image URL counts. Profile links are not images. */
export function extractImageUrl(candidates: (string | null | undefined)[]): string | null {
  for (const candidate of candidates) {
    if (!candidate) continue;
    for (const token of candidate.split(/[;\s]+/)) {
      const value = token.trim().replace(/[),.]+$/, "");
      if (IMAGE_URL.test(value)) return value;
    }
  }
  return null;
}

export function artistInitials(name: string): string {
  const parts = name.replace(/[^a-zA-Z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  return parts.slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");
}

export function toPublicArtistProfile(entity: PublicTalentEntity): PublicArtistProfile {
  const links = (entity.publicLinks ?? [])
    .filter((l) => /^https?:\/\//i.test(l.url))
    .map((l) => ({ scheme: l.scheme, label: LINK_LABELS[l.scheme] ?? l.scheme, url: l.url }));
  return {
    publicId: entity.publicId,
    name: entity.canonicalName,
    initials: artistInitials(entity.canonicalName),
    imageUrl: entity.imageUrl && IMAGE_URL.test(entity.imageUrl) ? entity.imageUrl : extractImageUrl(links.map((l) => l.url)),
    location: [entity.city, entity.region, entity.countryCode].filter(Boolean).join(", ") || null,
    roles: entity.roles,
    genres: entity.genres,
    followers: entity.followers ?? null,
    links,
    claimed: entity.verificationStatus === "claimed" || entity.verificationStatus === "identity_verified",
    claimHref: `/talent-index/${entity.publicId}#claim`,
    profileHref: `/talent-index/${entity.publicId}`,
  };
}

export interface ArtistDirectoryPage {
  profiles: PublicArtistProfile[];
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
}

/** Pagination math proven at 18k scale in tests; page is 1-based. */
export function paginateArtists(
  entities: PublicTalentEntity[],
  total: number,
  page: number,
  pageSize = 48,
): ArtistDirectoryPage {
  const safePageSize = Math.min(Math.max(pageSize, 1), 100);
  const pageCount = Math.max(1, Math.ceil(total / safePageSize));
  const safePage = Math.min(Math.max(page, 1), pageCount);
  return {
    profiles: entities.map(toPublicArtistProfile),
    total,
    page: safePage,
    pageCount,
    pageSize: safePageSize,
  };
}
