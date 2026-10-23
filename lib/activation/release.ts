/**
 * Release-date trigger (WS3, QA finding F3): pure logic for the artist's
 * next release date, the dashboard countdown and the release checklist.
 *
 * Storage is the localStorage/profile-field pattern already used across the
 * app (AgentNudges, LearnClient): it works today with zero schema, and the
 * optional server table in supabase/migrations/033_release_dates.sql stays
 * unapplied until Patrick's tap. Nothing here depends on that table, so the
 * feature fails graceful either way.
 *
 * Pure and client-safe; unit-tested in tests/ws3-payment-triggers.test.ts.
 */

export const RELEASE_STORAGE_KEY = "ap-release-v1";

export interface ReleaseInfo {
  /** Song or project title the artist entered. Their words, never invented. */
  title: string;
  /** Release date, YYYY-MM-DD. */
  date: string;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidReleaseDate(v: unknown): v is string {
  if (typeof v !== "string" || !DATE_RE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

export function sanitizeReleaseInfo(raw: unknown): ReleaseInfo | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (!isValidReleaseDate(o.date)) return null;
  const title = typeof o.title === "string" ? o.title.trim().slice(0, 120) : "";
  return { title, date: o.date };
}

export function loadRelease(storage: Pick<Storage, "getItem"> | null | undefined): ReleaseInfo | null {
  try {
    const raw = storage?.getItem(RELEASE_STORAGE_KEY);
    return raw ? sanitizeReleaseInfo(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveRelease(storage: Pick<Storage, "setItem"> | null | undefined, info: ReleaseInfo): boolean {
  const clean = sanitizeReleaseInfo(info);
  if (!clean) return false;
  try {
    storage?.setItem(RELEASE_STORAGE_KEY, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}

export function clearRelease(storage: Pick<Storage, "removeItem"> | null | undefined): void {
  try {
    storage?.removeItem(RELEASE_STORAGE_KEY);
  } catch {
    /* nothing to clear */
  }
}

/** Whole days from the UTC calendar date of `now` to the release date. */
export function daysUntilRelease(date: string, now: Date = new Date()): number | null {
  if (!isValidReleaseDate(date)) return null;
  const target = Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)));
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((target - today) / 86_400_000);
}

export function countdownLabel(days: number): string {
  if (days === 0) return "Release day is today";
  if (days === 1) return "1 day to release";
  if (days > 1) return `${days} days to release`;
  if (days === -1) return "Released 1 day ago";
  return `Released ${-days} days ago`;
}

export type ReleasePhase = "none" | "early" | "readiness" | "pitch_window" | "today" | "released";

/**
 * Release-readiness moments: inside 30 days the release checklist matters,
 * inside 7 days the Spotify pitch deadline (7 days before release, per the
 * Music Industry Playbook) is the hard external deadline. Upgrade framing
 * belongs at these moments only, never as a generic banner.
 */
export function releasePhase(days: number | null): ReleasePhase {
  if (days === null) return "none";
  if (days < 0) return "released";
  if (days === 0) return "today";
  if (days <= 7) return "pitch_window";
  if (days <= 30) return "readiness";
  return "early";
}

export function isReadinessMoment(days: number | null): boolean {
  const p = releasePhase(days);
  return p === "readiness" || p === "pitch_window" || p === "today";
}

/** Coarse bucket for event meta: no exact dates (and no titles) leave the browser. */
export function daysBucket(days: number | null): string {
  if (days === null) return "unset";
  if (days < 0) return "past";
  if (days === 0) return "today";
  if (days <= 7) return "1-7";
  if (days <= 30) return "8-30";
  return "31+";
}

export interface ReleaseChecklistItem {
  id: string;
  label: string;
  detail: string;
}

/** The pre-release jobs, in deadline order. Static guidance, no fake state. */
export function releaseChecklist(days: number | null): ReleaseChecklistItem[] {
  const items: ReleaseChecklistItem[] = [
    {
      id: "registrations",
      label: "Register the songs before release day",
      detail: "PRO works, The MLC and SoundExchange registrations are far easier before the release is live. Run the royalty health check below.",
    },
    {
      id: "splits",
      label: "Sign split sheets for every co-write",
      detail: "Registrations and claims get stuck without signed splits. The Vault has a free split sheet template.",
    },
    {
      id: "epk",
      label: "Have the EPK ready to send",
      detail: "Press and playlist contacts move fast around a release. Build the EPK from facts you have already saved.",
    },
  ];
  if (days !== null && days > 7) {
    items.unshift({
      id: "pitch",
      label: "Pitch to Spotify for Artists at least 7 days before release",
      detail: `That deadline lands ${days - 7} ${days - 7 === 1 ? "day" : "days"} from now. An unpitched release misses Release Radar pitching.`,
    });
  } else if (days !== null && days >= 0 && days <= 7) {
    items.unshift({
      id: "pitch",
      label: "Pitch window is closing",
      detail: "Spotify for Artists pitching needs an unreleased track at least 7 days out. If the track is already delivered, pitch it today.",
    });
  }
  return items;
}
