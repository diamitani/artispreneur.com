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
  /** Boolean only. Private contact values never enter this shape. */
  contactRouteExists?: boolean;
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
/** Enriched profile pictures from public og:image (Instagram/SoundCloud CDNs). */
const CDN_IMAGE_URL = /^https:\/\/(?:[a-z0-9-]+\.)*(?:cdninstagram\.com|fbcdn\.net|sndcdn\.com)\/[^\s]+$/i;
export function isDisplayableImageUrl(url: string | null | undefined): boolean {
  return Boolean(url && (IMAGE_URL.test(url) || CDN_IMAGE_URL.test(url)));
}

/**
 * Card subtitle slot. Never "location not listed" style copy: followers
 * first, then location, genres, public-link platforms, claimed status.
 */
export function artistCardSubtitle(profile: PublicArtistProfile): string {
  if (profile.followers) return `${profile.followers.toLocaleString("en-US")} followers`;
  if (profile.location) return profile.location;
  if (profile.genres.length > 0) return profile.genres.join(" · ");
  if (profile.links.length > 0) return `On ${profile.links.map((l) => l.label).join(" · ")}`;
  if (profile.roles.length > 0) return profile.roles.join(" · ");
  return profile.claimed ? "Claimed artist page" : "Artist listing";
}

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
    imageUrl: isDisplayableImageUrl(entity.imageUrl) ? entity.imageUrl! : extractImageUrl(links.map((l) => l.url)),
    location: [entity.city, entity.region, entity.countryCode].filter(Boolean).join(", ") || null,
    roles: entity.roles,
    genres: entity.genres,
    followers: entity.followers ?? null,
    links,
    claimed: entity.verificationStatus === "claimed" || entity.verificationStatus === "identity_verified",
    contactRouteExists: Boolean(entity.contactRouteExists),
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

// ---------------------------------------------------------------------------
// Unified multi-directory: Talent Index artists plus claimed artist pages in
// ONE list. No featured section. Filters, sort, and pagination are pure so
// they are proven in tests at 18k scale and shared by grid and table views.
// ---------------------------------------------------------------------------

export type ArtistDirectoryView = "grid" | "table";
export type ArtistDirectorySort = "complete" | "name" | "followers";

export interface ArtistDirectoryFilters {
  q?: string;
  role?: string;
  genre?: string;
  location?: string;
  platform?: string;
  followers?: string; // bucket: "any" | "1k" | "10k" | "100k" | "1m"
  claimed?: string; // "claimed" | "unclaimed"
  sort: ArtistDirectorySort;
  view: ArtistDirectoryView;
  page: number;
}

export const ARTIST_PLATFORMS = [
  "soundcloud",
  "instagram",
  "website",
  "spotify",
  "youtube",
  "facebook",
] as const;

export const FOLLOWER_BUCKETS: Record<string, number> = {
  "1k": 1_000,
  "10k": 10_000,
  "100k": 100_000,
  "1m": 1_000_000,
};

export function parseArtistDirectoryParams(
  params: Record<string, string | undefined> = {},
): ArtistDirectoryFilters {
  const clean = (v?: string) => (v && v.trim() ? v.trim() : undefined);
  return {
    q: clean(params.q ?? params.index_q),
    role: clean(params.role),
    genre: clean(params.genre),
    location: clean(params.location),
    platform: clean(params.platform)?.toLowerCase(),
    followers: clean(params.followers),
    claimed: clean(params.claimed),
    sort: params.sort === "followers" ? "followers" : params.sort === "name" ? "name" : "complete",
    view: params.view === "table" ? "table" : "grid",
    page: Math.max(1, Number(params.page ?? params.index_page ?? 1) || 1),
  };
}

export function artistDirectoryHref(
  filters: ArtistDirectoryFilters,
  overrides: Partial<ArtistDirectoryFilters> = {},
): string {
  const merged = { ...filters, ...overrides };
  const sp = new URLSearchParams();
  if (merged.q) sp.set("q", merged.q);
  if (merged.role) sp.set("role", merged.role);
  if (merged.genre) sp.set("genre", merged.genre);
  if (merged.location) sp.set("location", merged.location);
  if (merged.platform) sp.set("platform", merged.platform);
  if (merged.followers) sp.set("followers", merged.followers);
  if (merged.claimed) sp.set("claimed", merged.claimed);
  if (merged.sort !== "complete") sp.set("sort", merged.sort);
  if (merged.view !== "grid") sp.set("view", merged.view);
  if (merged.page > 1) sp.set("page", String(merged.page));
  const qs = sp.toString();
  return qs ? `/artists?${qs}` : "/artists";
}

function norm(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}


/**
 * Completeness score (Patrick Dec 21): richest listings first.
 * Instagram, a contact route (boolean only, never the private value),
 * and a follower count weigh most. SoundCloud alone scores near zero,
 * so SoundCloud-only listings sink to the last pages.
 */
export function artistCompletenessScore(p: PublicArtistProfile): number {
  const schemes = new Set(p.links.map((l) => l.scheme.toLowerCase()));
  let score = 0;
  if (schemes.has("instagram")) score += 30;
  if (p.contactRouteExists) score += 30;
  if (p.followers != null && p.followers > 0) {
    score += 20 + Math.min(10, Math.floor(Math.log10(p.followers + 1) * 2));
  }
  if (schemes.has("website")) score += 8;
  if (schemes.has("spotify")) score += 8;
  if (schemes.has("youtube")) score += 6;
  if (schemes.has("facebook")) score += 6;
  if (schemes.has("soundcloud")) score += 2;
  schemes.forEach((scheme) => {
    if (!["instagram","website","spotify","youtube","facebook","soundcloud"].includes(scheme)) score += 3;
  });
  if (p.imageUrl) score += 8;
  if (p.genres.length) score += 4;
  if (p.location) score += 4;
  if (p.roles.length > 1) score += 2;
  if (p.claimed) score += 5;
  return score;
}

/** Deterministic seeded hash so shuffle is stable across pagination. */
export function artistShuffleKey(publicId: string, seed: string): number {
  let hash = 0x811c9dc5;
  const input = `${seed}:${publicId}`;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Daily seed (UTC): order rotates once a day, stable within the day. */
export function artistDirectoryDailySeed(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function filterArtistProfiles(
  profiles: PublicArtistProfile[],
  filters: ArtistDirectoryFilters,
  seed: string = artistDirectoryDailySeed(),
): PublicArtistProfile[] {
  const q = filters.q ? norm(filters.q) : "";
  const minFollowers = filters.followers ? FOLLOWER_BUCKETS[filters.followers] : undefined;
  const filtered = profiles.filter((p) => {
    if (q && !norm(p.name).includes(q)) return false;
    if (filters.role && !p.roles.some((r) => norm(r) === norm(filters.role!))) return false;
    if (filters.genre && !p.genres.some((g) => norm(g).includes(norm(filters.genre!)))) return false;
    if (filters.location && !norm(p.location ?? "").includes(norm(filters.location))) return false;
    if (filters.platform && !p.links.some((l) => l.scheme.toLowerCase() === filters.platform)) return false;
    if (minFollowers !== undefined && (p.followers ?? 0) < minFollowers) return false;
    if (filters.claimed === "claimed" && !p.claimed) return false;
    if (filters.claimed === "unclaimed" && p.claimed) return false;
    return true;
  });
  if (filters.sort === "followers") {
    filtered.sort((a, b) => (b.followers ?? 0) - (a.followers ?? 0) || a.name.localeCompare(b.name));
  } else if (filters.sort === "name") {
    filtered.sort((a, b) => a.name.localeCompare(b.name));
  } else {
    // Default: most complete first, randomized within equal score via
    // seeded hash of publicId, so pages never duplicate or skip.
    const scored = filtered.map((p) => ({
      p,
      score: artistCompletenessScore(p),
      key: artistShuffleKey(p.publicId, seed),
    }));
    scored.sort((a, b) => b.score - a.score || a.key - b.key || a.p.publicId.localeCompare(b.p.publicId));
    return scored.map((x) => x.p);
  }
  return filtered;
}

export interface ArtistDirectoryFacets {
  roles: { value: string; count: number }[];
  genres: { value: string; count: number }[];
  locations: { value: string; count: number }[];
  platforms: { value: string; label: string; count: number }[];
  claimed: number;
  unclaimed: number;
}

export function artistDirectoryFacets(profiles: PublicArtistProfile[]): ArtistDirectoryFacets {
  const count = (pick: (p: PublicArtistProfile) => string[]) => {
    const map = new Map<string, number>();
    for (const p of profiles) for (const v of pick(p)) if (v) map.set(v, (map.get(v) ?? 0) + 1);
    return Array.from(map.entries())
      .map(([value, n]) => ({ value, count: n }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  };
  return {
    roles: count((p) => p.roles).slice(0, 20),
    genres: count((p) => p.genres).slice(0, 20),
    locations: count((p) => (p.location ? [p.location] : [])).slice(0, 20),
    platforms: ARTIST_PLATFORMS.map((scheme) => ({
      value: scheme,
      label: LINK_LABELS[scheme] ?? scheme,
      count: profiles.filter((p) => p.links.some((l) => l.scheme.toLowerCase() === scheme)).length,
    })).filter((p) => p.count > 0),
    claimed: profiles.filter((p) => p.claimed).length,
    unclaimed: profiles.filter((p) => !p.claimed).length,
  };
}

/** One page of the unified directory. Page size 48 in both views. */
export function paginateProfiles(
  profiles: PublicArtistProfile[],
  page: number,
  pageSize = 48,
): ArtistDirectoryPage {
  const safePageSize = Math.min(Math.max(pageSize, 1), 100);
  const pageCount = Math.max(1, Math.ceil(profiles.length / safePageSize));
  const safePage = Math.min(Math.max(page, 1), pageCount);
  return {
    profiles: profiles.slice((safePage - 1) * safePageSize, safePage * safePageSize),
    total: profiles.length,
    page: safePage,
    pageCount,
    pageSize: safePageSize,
  };
}

/**
 * Merge claimed artist pages into the Talent Index list as equals.
 * A claimed page wins over a same-name index listing; everyone else,
 * Patrick included, is one listing among all.
 */
export function mergeArtistProfiles(
  indexProfiles: PublicArtistProfile[],
  claimedProfiles: PublicArtistProfile[],
): PublicArtistProfile[] {
  const claimedNames = new Set(claimedProfiles.map((p) => norm(p.name)));
  return [
    ...claimedProfiles,
    ...indexProfiles.filter((p) => !claimedNames.has(norm(p.name))),
  ];
}
