/**
 * THE artist type registry (ARTIST-TYPE-DESIGN.md Sections 1 and 3).
 * All type variation in WS9 lives here and only here: kinds, music
 * subtypes, operator overlay, type sources, module vocabulary, and the
 * suggestion flow. Import this module everywhere; never fork type logic.
 *
 * Hard rules encoded here:
 * - Points, referral, billing and contracts are per ACCOUNT, never per
 *   type. Nothing in this registry touches them.
 * - Type changes content, order and vocabulary only. Never mechanism,
 *   never pricing.
 * - Behavioral detection is suggestion only. suggestKind/suggestSubtype
 *   return a suggestion object; nothing here writes a type. A type is set
 *   only through an explicit source (self_selected, quiz, imported, or
 *   inferred_confirmed after the artist taps confirm). No silent
 *   re-typing exists in this codebase.
 */

export const ARTIST_KINDS = ["musician", "comedian", "actor", "other_creator"] as const;
export type ArtistKind = (typeof ARTIST_KINDS)[number];

/** Operator is an overlay role over artist accounts, never a kind. */
export const OPERATOR_ROLES = ["self", "manager", "label"] as const;
export type OperatorRole = (typeof OPERATOR_ROLES)[number];

export const TYPE_SOURCES = ["self_selected", "quiz", "imported", "inferred_confirmed"] as const;
export type TypeSource = (typeof TYPE_SOURCES)[number];

/**
 * Music subtypes. Registry order is the build depth order from the
 * design: recording_artist, dj, producer, performing_artist,
 * session_artist, songwriter. A profile stores its subtypes as an
 * ORDERED array where the first element is the primary subtype.
 */
export const MUSIC_SUBTYPES = [
  "recording_artist",
  "dj",
  "producer",
  "performing_artist",
  "session_artist",
  "songwriter",
] as const;
export type MusicSubtype = (typeof MUSIC_SUBTYPES)[number];

export interface SubtypeDefinition {
  id: MusicSubtype;
  /** The word the artist uses for what they do (vocabulary forks live here). */
  workWord: string;
  /** Spine work types this subtype's catalog is made of. */
  catalogWorkTypes: string[];
  /** Rights direction note for audit scoping. */
  rightsNote: string;
  /** Registry id of the fund route when this subtype has one. */
  fundRoute: string | null;
}

export const SUBTYPE_DEFINITIONS: Record<MusicSubtype, SubtypeDefinition> = {
  recording_artist: {
    id: "recording_artist",
    workWord: "tracks",
    catalogWorkTypes: ["track"],
    rightsNote: "Full Recover and Monitor surface: PRO, MLC, SoundExchange, funds, PPL, PRS.",
    fundRoute: "afm_sag_aftra",
  },
  dj: {
    id: "dj",
    workWord: "sets",
    catalogWorkTypes: ["set", "edit", "track"],
    rightsNote:
      "Rights run both directions: cue sheet hygiene for other artists music inside sets, plus own-original, edit and remix claims (PRO and SoundExchange) on the DJ's own works.",
    fundRoute: null,
  },
  producer: {
    id: "producer",
    workWord: "beats",
    catalogWorkTypes: ["beat", "track"],
    rightsNote: "Credits and placements: producer is a spine contributor role, splits captured at placement.",
    fundRoute: null,
  },
  performing_artist: {
    id: "performing_artist",
    workWord: "shows",
    catalogWorkTypes: ["track", "live_recording"],
    rightsNote: "Live-first: proof of draw and press feed the worth frame; registrations still run through the spine.",
    fundRoute: null,
  },
  session_artist: {
    id: "session_artist",
    workWord: "sessions",
    catalogWorkTypes: ["session"],
    rightsNote:
      "Contributor-scoped audit: credit correctness per recording plus AFM and SAG-AFTRA Fund eligibility and the SoundExchange non-featured route. PRO only where a writing share exists.",
    fundRoute: "afm_sag_aftra",
  },
  songwriter: {
    id: "songwriter",
    workWord: "songs",
    catalogWorkTypes: ["work"],
    rightsNote: "Works-first: every recording of a work checked, writer shares and IPI consistency across registries.",
    fundRoute: null,
  },
};

/* ------------------------------------------------------------------ */
/* Coercion (fail closed to the shared core, never to a wrong type)    */
/* ------------------------------------------------------------------ */

export function asArtistKind(value: unknown): ArtistKind {
  return typeof value === "string" && (ARTIST_KINDS as readonly string[]).includes(value)
    ? (value as ArtistKind)
    : "musician";
}

export function asOperatorRole(value: unknown): OperatorRole {
  return typeof value === "string" && (OPERATOR_ROLES as readonly string[]).includes(value)
    ? (value as OperatorRole)
    : "self";
}

/** Ordered subtypes, deduped, invalid values dropped. First stays primary. */
export function asMusicSubtypes(value: unknown): MusicSubtype[] {
  if (!Array.isArray(value)) return [];
  const valid = new Set<string>(MUSIC_SUBTYPES as readonly string[]);
  const out: MusicSubtype[] = [];
  for (const v of value) {
    if (typeof v === "string" && valid.has(v) && !out.includes(v as MusicSubtype)) {
      out.push(v as MusicSubtype);
    }
  }
  return out;
}

export function asAlsoKinds(value: unknown): ArtistKind[] {
  if (!Array.isArray(value)) return [];
  const out: ArtistKind[] = [];
  for (const v of value) {
    if (typeof v === "string" && (ARTIST_KINDS as readonly string[]).includes(v) && !out.includes(v as ArtistKind)) {
      out.push(v as ArtistKind);
    }
  }
  return out;
}

export function asTypeSource(value: unknown): TypeSource {
  return typeof value === "string" && (TYPE_SOURCES as readonly string[]).includes(value)
    ? (value as TypeSource)
    : "self_selected";
}

export function asTypeConfidence(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0;
}

export interface TypeProfile {
  artistKind: ArtistKind;
  musicSubtypes: MusicSubtype[];
  primarySubtype: MusicSubtype | null;
  alsoKinds: ArtistKind[];
  operatorRole: OperatorRole;
  typeSource: TypeSource;
  typeConfidence: number;
}

export function typeProfileFromRow(row: Record<string, unknown> | null | undefined): TypeProfile {
  const subtypes = asMusicSubtypes(row?.music_subtypes);
  return {
    artistKind: asArtistKind(row?.artist_kind),
    musicSubtypes: subtypes,
    primarySubtype: subtypes[0] ?? null,
    alsoKinds: asAlsoKinds(row?.also_kinds),
    operatorRole: asOperatorRole(row?.operator_role),
    typeSource: asTypeSource(row?.type_source),
    typeConfidence: asTypeConfidence(row?.type_confidence),
  };
}

/* ------------------------------------------------------------------ */
/* Type history (append-only)                                          */
/* ------------------------------------------------------------------ */

export interface TypeHistoryEntry {
  at: string;
  kind: ArtistKind;
  musicSubtypes: MusicSubtype[];
  source: TypeSource;
  note: string;
}

/** Returns a NEW history array with the entry appended. Never mutates, never removes. */
export function appendTypeHistory(
  history: unknown,
  entry: TypeHistoryEntry,
): TypeHistoryEntry[] {
  const prior = Array.isArray(history) ? (history as TypeHistoryEntry[]) : [];
  return [...prior, entry];
}

/* ------------------------------------------------------------------ */
/* Behavioral detection: suggestion only, one tap, logged on confirm   */
/* ------------------------------------------------------------------ */

export interface TypeSignals {
  beatsListed?: number;
  setsPublished?: number;
  sessionsLogged?: number;
  ownReleases?: number;
  worksWrittenForOthers?: number;
}

export interface TypeSuggestion {
  kind: "music_subtype";
  subtype: MusicSubtype;
  reason: string;
  chipText: string;
}

/**
 * Pure suggestion from behavior signals. Returns null below threshold.
 * This function cannot set a type: callers show the chip, and only a
 * confirmed tap may write the subtype with source inferred_confirmed.
 */
export function suggestSubtypeFromSignals(signals: TypeSignals): TypeSuggestion | null {
  if ((signals.beatsListed ?? 0) >= 3) {
    return {
      kind: "music_subtype",
      subtype: "producer",
      reason: "Beat listings created on this account.",
      chipText: "Looks like you produce for other artists. Want the producer home screen?",
    };
  }
  if ((signals.setsPublished ?? 0) >= 2) {
    return {
      kind: "music_subtype",
      subtype: "dj",
      reason: "Recorded sets published on this account.",
      chipText: "Looks like you DJ. Want the DJ home screen, with sets front and center?",
    };
  }
  if ((signals.sessionsLogged ?? 0) >= 3) {
    return {
      kind: "music_subtype",
      subtype: "session_artist",
      reason: "Sessions logged as a contributor on other artists recordings.",
      chipText: "Looks like you play sessions for other artists. Want the session artist home screen?",
    };
  }
  if ((signals.worksWrittenForOthers ?? 0) >= 3) {
    return {
      kind: "music_subtype",
      subtype: "songwriter",
      reason: "Works written for other artists outnumber own releases.",
      chipText: "Looks like you write songs for other artists. Want the songwriter home screen?",
    };
  }
  return null;
}

/** The only write shape a confirmed suggestion may produce. */
export function confirmedSuggestionEntry(
  suggestion: TypeSuggestion,
  current: TypeProfile,
  atIso: string,
): { musicSubtypes: MusicSubtype[]; source: TypeSource; historyEntry: TypeHistoryEntry } {
  const musicSubtypes = [suggestion.subtype, ...current.musicSubtypes.filter((s) => s !== suggestion.subtype)];
  return {
    musicSubtypes,
    source: "inferred_confirmed",
    historyEntry: {
      at: atIso,
      kind: current.artistKind,
      musicSubtypes,
      source: "inferred_confirmed",
      note: `Suggestion confirmed by the artist: ${suggestion.reason}`,
    },
  };
}
