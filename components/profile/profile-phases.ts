/**
 * WS11 P2 and P3: typed stubs only. P1 (the profile page) is the built
 * deliverable this sprint. These contracts fix the shapes the later
 * phases fill in, so P2 and P3 land as data work, not redesigns.
 *
 * P2 feed: per ARTIST-TYPE-DESIGN.md Section 2.10 item 4, the feed is
 * assembled from spine events plus Daily News artist mentions before it
 * is a posting tool, so a new profile already has a living page. Posts
 * join later. No feed renders publicly this sprint.
 *
 * P3 subtype modules: resolved BY music subtype from the WS9 note
 * (.sprint/WS9-artist-type-note.md). Music subtypes only this sprint.
 * Comedian and actor modules are design only and intentionally absent.
 */
import type { MusicSubtype } from "../../lib/spine/types";

export type FeedItemKind = "post" | "activity" | "news_mention";

export interface FeedItem {
  id: string;
  kind: FeedItemKind;
  /** Where the item comes from: a spine event, a Daily News mention, or (later) an artist post. */
  origin: "spine_event" | "daily_news" | "post";
  /** ISO timestamp, used for ordering only. Display formatting is a P2 concern. */
  at: string;
  title: string;
  body?: string;
  /** External source for news mentions. Required for kind news_mention when P2 ships. */
  sourceUrl?: string;
  sourceName?: string;
}

/** P2 contract: an empty array is the correct sprint state. */
export type ProfileFeed = FeedItem[];

export interface SubtypeModule {
  subtype: MusicSubtype;
  /** Stable module key, for example "dj-booking-outreach". */
  key: string;
  title: string;
  /** What the module does, in one plain sentence. No em or en dashes. */
  summary: string;
  phase: "P3";
  status: "stub";
}

/** Module map from .sprint/WS9-artist-type-note.md, music subtypes only. */
export const SUBTYPE_MODULES: SubtypeModule[] = [
  { subtype: "dj", key: "dj-booking-outreach", title: "Booking and outreach", summary: "Venue outreach and booking follow up for DJs.", phase: "P3", status: "stub" },
  { subtype: "dj", key: "dj-set-building", title: "Set building", summary: "Set building resources and recorded set playlists.", phase: "P3", status: "stub" },
  { subtype: "dj", key: "dj-licensing", title: "Licensing", summary: "Licensing checks for recorded sets and mixes.", phase: "P3", status: "stub" },
  { subtype: "producer", key: "producer-beat-sales", title: "Beat sales", summary: "Beat sales, client finding, and beat platform submissions.", phase: "P3", status: "stub" },
  { subtype: "producer", key: "producer-collabs", title: "Collaborations", summary: "Collaboration outreach and producer website tools.", phase: "P3", status: "stub" },
  { subtype: "performing_artist", key: "performing-press", title: "Reviews and interviews", summary: "Blog reviews, interviews, and press follow up.", phase: "P3", status: "stub" },
  { subtype: "performing_artist", key: "performing-content", title: "Social and content", summary: "Social growth and content planning for performing artists.", phase: "P3", status: "stub" },
  { subtype: "session_artist", key: "session-credits", title: "Credits and hireability", summary: "Session credits and hireability proof for session work.", phase: "P3", status: "stub" },
  { subtype: "songwriter", key: "songwriter-splits", title: "Splits and registration", summary: "Split sheets and work registration for songwriters.", phase: "P3", status: "stub" },
  { subtype: "recording_artist", key: "recording-releases", title: "Releases and catalog", summary: "Release planning and catalog care for recording artists.", phase: "P3", status: "stub" },
];

export function modulesForSubtypes(subtypes: readonly string[]): SubtypeModule[] {
  const wanted = new Set(subtypes);
  return SUBTYPE_MODULES.filter((m) => wanted.has(m.subtype));
}
