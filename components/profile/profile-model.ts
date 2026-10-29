/**
 * WS11 artist profile page: pure view model and data shaping.
 *
 * Everything here is deterministic and database free so tests can pin it
 * and the server page can render with zero client side data waterfalls.
 * Completeness is computed ONLY from the WS4b table in lib/points.ts
 * (POINT_ACTIONS + completedActionIds). This module never redefines an
 * action, a points value, or a link key.
 */
import {
  LINK_KEYS,
  type ArtistLinks,
  type ArtistListing,
  type LinkKey,
} from "../../lib/artist-listing-shared";
import {
  MAX_EARNABLE_POINTS,
  POINT_ACTIONS,
  completedActionIds,
  pointsForActions,
  type PointAction,
  type ProfileCompletionSnapshot,
} from "../../lib/points";
import type { IntakeAnswers } from "../../lib/intake";
import {
  asArtistKind,
  asMusicSubtypes,
} from "../../lib/spine/type-registry";

export { LINK_KEYS, MAX_EARNABLE_POINTS, POINT_ACTIONS };
export type { LinkKey, PointAction };

/** One catalog track as shown on the public page. Source is required so a track is never presented without provenance. */
export interface ProfileTrack {
  title: string;
  /** Release or project the track belongs to, when the artist supplied one. */
  project?: string;
  /** Credit line exactly as supplied, for example who produced and wrote it. */
  credit?: string;
  /** External listen URL, when one exists in the data. */
  url?: string;
  /** Where this track record came from, shown in tests and the report, not as page copy. */
  source: string;
}

/**
 * A metric may render ONLY when it carries a source label. Unsourced
 * numbers are dropped by buildProfileView, never displayed.
 */
export interface ProfileMetric {
  label: string;
  value: string;
  source: string;
}

/** The full shape the profile page renders. Server built, client static. */
export interface ArtistProfileView {
  slug: string;
  name: string;
  genre: string;
  city: string;
  bio: string;
  imageUrl: string;
  websiteUrl: string;
  bookingEmail: string;
  links: ArtistLinks;
  status: "claimed" | "unclaimed";
  isPublished: boolean;
  /** WS9 field: profiles.artist_kind (ARTIST-TYPE-DESIGN.md Section 1.3). Defaults to musician until the column lands. */
  artistKind: string;
  /** WS9 field: profiles.music_subtypes, ordered, first element is the primary subtype. Empty until the column lands. */
  musicSubtypes: string[];
  tracks: ProfileTrack[];
  /** Public EPK slug under /epk/<slug> when this artist has one (lib/epk/public-epks). */
  epkSlug?: string;
  metrics: ProfileMetric[];
}

export const ARTIST_KIND_LABELS: Record<string, string> = {
  musician: "Musician",
  comedian: "Comedian",
  actor: "Actor",
  other_creator: "Creator",
};

/** Back compat alias: the field was renamed artist_type to artist_kind by the WS9 registry. */
export const ARTIST_TYPE_LABELS = ARTIST_KIND_LABELS;

export const MUSIC_SUBTYPE_LABELS: Record<string, string> = {
  dj: "DJ",
  producer: "Producer",
  performing_artist: "Performing artist",
  session_artist: "Session artist",
  songwriter: "Songwriter",
  recording_artist: "Recording artist",
};

export function artistKindLabel(value: string): string {
  return ARTIST_KIND_LABELS[value] ?? value;
}

/** Alias for artistKindLabel. */
export const artistTypeLabel = artistKindLabel;

export function musicSubtypeLabel(value: string): string {
  return MUSIC_SUBTYPE_LABELS[value] ?? value;
}

export interface ProfileExtras {
  /** Design field name (Section 1.3). artistType is accepted as a legacy alias. */
  artistKind?: string | null;
  artistType?: string | null;
  musicSubtypes?: readonly string[] | null;
  tracks?: ProfileTrack[];
  epkSlug?: string;
  metrics?: ProfileMetric[];
}

/** Only metrics with a real value AND a named source survive. Everything else is omitted entirely. */
export function sourcedMetrics(metrics: ProfileMetric[] | undefined): ProfileMetric[] {
  if (!metrics) return [];
  return metrics.filter(
    (m) => m.label.trim() && m.value.trim() && m.source.trim(),
  );
}

/**
 * Shape an ArtistListing (migration 022 row, public columns only) into the
 * page view model. Spine fields arrive via extras today because
 * artist_listings has no artist_type columns; when WS9 exposes them on the
 * listing read, they drop into extras with no component change.
 */
export function buildProfileView(
  listing: ArtistListing,
  extras: ProfileExtras = {},
): ArtistProfileView {
  return {
    slug: listing.slug,
    name: listing.name,
    genre: listing.genre,
    city: listing.city,
    bio: listing.bio,
    imageUrl: listing.imageUrl,
    websiteUrl: listing.websiteUrl,
    bookingEmail: listing.bookingEmail,
    links: listing.links ?? {},
    status: listing.status,
    isPublished: listing.isPublished,
    artistKind: asArtistKind(extras.artistKind ?? extras.artistType ?? undefined),
    musicSubtypes: asMusicSubtypes(
      extras.musicSubtypes ? [...extras.musicSubtypes] : undefined,
    ),
    tracks: (extras.tracks ?? []).filter((t) => t.title.trim()),
    epkSlug: extras.epkSlug,
    metrics: sourcedMetrics(extras.metrics),
  };
}

/** The link rows the page renders, in the canonical LINK_KEYS order. */
export function presentLinks(view: Pick<ArtistProfileView, "links">): { key: LinkKey; url: string }[] {
  return LINK_KEYS.filter((key) => Boolean(view.links[key])).map((key) => ({
    key,
    url: view.links[key] as string,
  }));
}

/* ------------------------------------------------------------------ */
/* Completeness, mapped 1:1 onto the WS4b earn table                   */
/* ------------------------------------------------------------------ */

export interface CompletenessView {
  /** Share of POINT_ACTIONS completed, 0 to 100. */
  percent: number;
  doneCount: number;
  totalCount: number;
  /** Points the completed actions are worth, from the WS4b table. */
  earnedPoints: number;
  /** Total points on the WS4b table (MAX_EARNABLE_POINTS). */
  possiblePoints: number;
  completed: PointAction[];
  missing: PointAction[];
}

/** Snapshot in the exact shape lib/points.ts expects, built from a listing plus optional intake answers. */
export function snapshotForView(
  view: Pick<
    ArtistProfileView,
    "name" | "bio" | "imageUrl" | "genre" | "city" | "websiteUrl" | "bookingEmail" | "links"
  >,
  intake?: Partial<IntakeAnswers> | null,
): ProfileCompletionSnapshot {
  return {
    listing: {
      name: view.name,
      bio: view.bio,
      imageUrl: view.imageUrl,
      genre: view.genre,
      city: view.city,
      websiteUrl: view.websiteUrl,
      bookingEmail: view.bookingEmail,
      links: view.links,
    },
    intake: intake ?? null,
  };
}

export function completenessForSnapshot(
  snapshot: ProfileCompletionSnapshot,
): CompletenessView {
  const doneIds = new Set(completedActionIds(snapshot));
  const completed = POINT_ACTIONS.filter((a) => doneIds.has(a.id));
  const missing = POINT_ACTIONS.filter((a) => !doneIds.has(a.id));
  return {
    percent:
      POINT_ACTIONS.length === 0
        ? 0
        : Math.round((completed.length / POINT_ACTIONS.length) * 100),
    doneCount: completed.length,
    totalCount: POINT_ACTIONS.length,
    earnedPoints: pointsForActions(completed.map((a) => a.id)),
    possiblePoints: MAX_EARNABLE_POINTS,
    completed,
    missing,
  };
}

export function completenessForView(
  view: ArtistProfileView,
  intake?: Partial<IntakeAnswers> | null,
): CompletenessView {
  return completenessForSnapshot(snapshotForView(view, intake));
}

/* ------------------------------------------------------------------ */
/* Personalization: module order and framing resolve BY SUBTYPE        */
/* (Mission doc 2026-10-23: profiles plus personalization are the     */
/* center. A DJ page leads with booking, a producer page with beats   */
/* and clients, a session page with credits, a recording artist page   */
/* with songs, EPK, and catalog.)                                      */
/* ------------------------------------------------------------------ */

export type ProfileModuleKey = "music" | "epk" | "credits" | "booking" | "about";

export const ALL_MODULE_KEYS: ProfileModuleKey[] = [
  "music",
  "epk",
  "credits",
  "booking",
  "about",
];

/**
 * The ONE type registry for the profile shell (ARTIST-TYPE-DESIGN.md
 * Section 3: type variation lives in a single registry file, never in
 * scattered conditionals). WS9 has no type registry in the tree yet, so
 * this registry is shaped to be lifted into lib/spine as the shared one:
 * keyed by subtype, carrying module order and framing. Depth order per
 * Section 4: recording_artist first, then dj, producer,
 * performing_artist, session_artist, songwriter.
 * Fields: artist_kind + music_subtypes (ordered, first is primary),
 * consumed through the coercion helpers in WS9's one registry,
 * lib/spine/type-registry.ts. This registry only adds the profile
 * shell's module order and framing on top of it. Chips render from
 * those fields when present and fall back to genre text when absent.
 */
export interface ProfileTypeRegistryEntry {
  order: ProfileModuleKey[];
  framing: Partial<Record<ProfileModuleKey, string>>;
}

export const PROFILE_TYPE_REGISTRY: Record<string, ProfileTypeRegistryEntry> = {
  recording_artist: {
    order: ["music", "epk", "credits", "about", "booking"],
    framing: { music: "Songs and catalog" },
  },
  dj: {
    order: ["booking", "music", "epk", "about", "credits"],
    framing: { music: "Sets and music", booking: "Bookings" },
  },
  producer: {
    order: ["music", "epk", "credits", "booking", "about"],
    framing: { music: "Beats and catalog", credits: "Production credits" },
  },
  performing_artist: {
    order: ["music", "booking", "epk", "about", "credits"],
    framing: { music: "Music", booking: "Book this artist" },
  },
  session_artist: {
    order: ["credits", "booking", "music", "epk", "about"],
    framing: { credits: "Credits and hireability", music: "Session work and music" },
  },
  songwriter: {
    order: ["music", "epk", "credits", "about", "booking"],
    framing: { music: "Songs and catalog", credits: "Writing credits" },
  },
};

/** Lead order per music subtype, derived from the registry. The first subtype an artist carries that has an entry wins. */
export const MODULE_ORDER_BY_SUBTYPE: Record<string, ProfileModuleKey[]> = Object.fromEntries(
  Object.entries(PROFILE_TYPE_REGISTRY).map(([key, entry]) => [key, entry.order]),
);

export const DEFAULT_MODULE_ORDER: ProfileModuleKey[] = [
  "music",
  "epk",
  "about",
  "credits",
  "booking",
];

/** Section heading framing per lead subtype, derived from the registry. */
export const MODULE_FRAMING: Record<string, Partial<Record<ProfileModuleKey, string>>> = Object.fromEntries(
  Object.entries(PROFILE_TYPE_REGISTRY).map(([key, entry]) => [key, entry.framing]),
);

export const MODULE_TITLES: Record<ProfileModuleKey, string> = {
  music: "Music and catalog",
  epk: "Press kit (EPK)",
  credits: "Credits",
  booking: "Booking",
  about: "About",
};

/** The subtype driving this page's layout: first carried subtype with a defined order. */
export function leadSubtype(view: Pick<ArtistProfileView, "musicSubtypes">): string | null {
  for (const subtype of view.musicSubtypes) {
    if (MODULE_ORDER_BY_SUBTYPE[subtype]) return subtype;
  }
  return null;
}

/** Ordered module keys for a profile. Every key appears exactly once. */
export function orderedModuleKeys(
  view: Pick<ArtistProfileView, "musicSubtypes">,
): ProfileModuleKey[] {
  const lead = leadSubtype(view);
  const base = lead ? MODULE_ORDER_BY_SUBTYPE[lead] : DEFAULT_MODULE_ORDER;
  const seen = new Set<ProfileModuleKey>();
  const out: ProfileModuleKey[] = [];
  for (const key of [...base, ...ALL_MODULE_KEYS]) {
    if (!seen.has(key)) {
      seen.add(key);
      out.push(key);
    }
  }
  return out;
}

export function moduleTitle(
  view: Pick<ArtistProfileView, "musicSubtypes">,
  key: ProfileModuleKey,
): string {
  const lead = leadSubtype(view);
  return (lead && MODULE_FRAMING[lead]?.[key]) || MODULE_TITLES[key];
}

/* ------------------------------------------------------------------ */
/* Proof strip (ARTIST-TYPE-DESIGN.md Section 2.10, item 2): the      */
/* shell's defining feature. 3 to 5 verified facts, every one with a  */
/* source, derived from the same records the page already renders.    */
/* A fact without a source never enters the strip.                    */
/* ------------------------------------------------------------------ */

export interface ProofFact {
  label: string;
  value: string;
  source: string;
}

export function proofFacts(view: ArtistProfileView): ProofFact[] {
  const facts: ProofFact[] = [];
  for (const track of view.tracks) {
    if (track.credit) {
      facts.push({ label: track.title, value: track.credit, source: track.source });
    }
  }
  if (view.epkSlug) {
    facts.push({
      label: "Press kit",
      value: "Public EPK published",
      source: "Artispreneur EPK registry, lib/epk/public-epks.ts",
    });
  }
  for (const metric of view.metrics) {
    facts.push({ label: metric.label, value: metric.value, source: metric.source });
  }
  return facts
    .filter((f) => f.label.trim() && f.value.trim() && f.source.trim())
    .slice(0, 5);
}
