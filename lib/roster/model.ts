/**
 * Roster workspace rules. Pure functions, no server imports, unit tested in
 * tests/roster.test.ts. Every number and sentence here re-derives from rows
 * the artist saved and agreed to share: nothing is estimated or invented.
 */

/* ------------------------------ consent scopes ----------------------------- */

export const ROSTER_SCOPES = ["catalog", "royalties", "contracts"] as const;
export type RosterScope = (typeof ROSTER_SCOPES)[number];

/** Exactly what each choice shares. Shown to the artist before they accept. */
export const SCOPE_COPY: Record<RosterScope, { label: string; shares: string; never: string }> = {
  catalog: {
    label: "Songs and splits",
    shares: "Song titles, ISRC codes, release status, split percentages and whether each split is signed.",
    never: "Not your audio files, or your collaborators' names and emails.",
  },
  royalties: {
    label: "Royalty gaps and deadlines",
    shares: "Gaps found by a royalty check, with the source and any deadline.",
    never: "Not your earnings, bank details or tax details.",
  },
  contracts: {
    label: "Contract status",
    shares: "Contract titles and whether each one is a draft, sent or signed.",
    never: "Not the wording of any contract.",
  },
};

export function cleanScopes(input: unknown): RosterScope[] {
  if (!Array.isArray(input)) return [];
  return ROSTER_SCOPES.filter((s) => input.includes(s));
}

/* ----------------------------------- seats --------------------------------- */

/** Seats every account gets while the roster workspace is in pilot. */
export const PILOT_SEATS = 3;
/** Label checkout range: the plan is built for rosters of 5 to 50 artists. */
export const LABEL_MIN_SEATS = 5;
export const LABEL_MAX_SEATS = 50;

/** Artists this account may have. Paid seats count only while the plan is active. */
export function seatLimit(p: { tier: string; subscription_status: string | null; subscription_seats: number } | null): number {
  const paid = p?.tier === "label" && (p.subscription_status === "active" || p.subscription_status === "trialing");
  return paid ? Math.max(PILOT_SEATS, Math.floor(p.subscription_seats) || 0) : PILOT_SEATS;
}

/* ---------------------------------- records -------------------------------- */

export interface RosterSong {
  title: string;
  isrc: string | null;
  status: string;
  splits: { publishing: number; master: number; status: string }[];
}
export interface RosterFinding { title: string; severity: "high" | "medium" | "low"; deadline: string | null; source: string }
export interface RosterContract { title: string; status: string }

/** null = the artist did not share it. "unavailable" = shared, but it could not be read. */
export type Shared<T> = T[] | null | "unavailable";
export interface RosterRecords { catalog: Shared<RosterSong>; royalties: Shared<RosterFinding>; contracts: Shared<RosterContract> }

export type ActionKind =
  | "deadline_passed" | "deadline" | "splits_total" | "isrc_missing" | "royalty_gap"
  | "splits_unsigned" | "splits_missing" | "contract_unsigned" | "catalog_empty" | "contract_draft";

export interface RosterAction {
  kind: ActionKind;
  artistId: string;
  artist: string;
  title: string;
  detail: string;
  /** YYYY-MM-DD, only when a source gives one. */
  deadline: string | null;
  /** A note the manager can copy and send. The app never sends it. */
  message: string;
}

/** Lower comes first. Money already at risk, then blockers, then housekeeping. */
const RANK: Record<ActionKind, number> = {
  deadline_passed: 0, deadline: 1, splits_total: 2, isrc_missing: 3, royalty_gap: 4,
  splits_unsigned: 5, splits_missing: 6, contract_unsigned: 7, catalog_empty: 8, contract_draft: 9,
};

const SITE = "https://www.artispreneur.com";
const round = (n: number) => Math.round(n * 100) / 100;
/** 33.33% three ways is 99.99%: rounding, not a mistake. */
const off100 = (n: number) => n > 0 && Math.abs(n - 100) > 0.05;

function totals(song: RosterSong) {
  return {
    publishing: round(song.splits.reduce((a, s) => a + s.publishing, 0)),
    master: round(song.splits.reduce((a, s) => a + s.master, 0)),
  };
}

/** What is still missing on one song's paperwork. Empty means it is complete. */
export function songGaps(song: RosterSong): ("isrc" | "splits_missing" | "splits_total" | "splits_unsigned")[] {
  const gaps: ReturnType<typeof songGaps> = [];
  if (!song.isrc?.trim()) gaps.push("isrc");
  const t = totals(song);
  if (song.splits.length === 0 || (t.publishing === 0 && t.master === 0)) gaps.push("splits_missing");
  else {
    if (off100(t.publishing) || off100(t.master)) gaps.push("splits_total");
    if (song.splits.some((s) => s.status !== "signed")) gaps.push("splits_unsigned");
  }
  return gaps;
}

/** "A", "B" and 3 more */
function names(titles: string[]): string {
  const shown = titles.slice(0, 3).map((t) => `"${t}"`);
  const more = titles.length - shown.length;
  if (more > 0) return `${shown.join(", ")} and ${more} more`;
  return shown.length > 1 ? `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}` : shown[0] ?? "";
}
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function artistActions(artist: { id: string; name: string }, records: RosterRecords, today: string): RosterAction[] {
  const out: RosterAction[] = [];
  const add = (kind: ActionKind, title: string, detail: string, ask: string, path: string, deadline: string | null = null) =>
    out.push({ kind, artistId: artist.id, artist: artist.name, title, detail, deadline, message: `Hi ${artist.name}, ${ask} You can do it here: ${SITE}${path}` });

  if (Array.isArray(records.catalog)) {
    const songs = records.catalog;
    if (songs.length === 0) {
      add("catalog_empty", "No songs saved yet", "Nothing can be checked until the first song is in their catalog.",
        "could you add your songs to your Artispreneur catalog? I can't check splits or codes until they're there.", "/app/catalog");
    }
    const having = (gap: ReturnType<typeof songGaps>[number]) => songs.filter((s) => songGaps(s).includes(gap));

    const wrong = having("splits_total");
    if (wrong.length) {
      const lines = wrong.slice(0, 3).map((s) => {
        const t = totals(s);
        const parts = [off100(t.publishing) ? `publishing ${t.publishing}%` : "", off100(t.master) ? `master ${t.master}%` : ""].filter(Boolean);
        return `"${s.title}" (${parts.join(", ")})`;
      });
      const list = `${lines.join("; ")}${wrong.length > 3 ? ` and ${wrong.length - 3} more` : ""}`;
      add("splits_total", `${count(wrong.length, "song has", "songs have")} splits that don't add up to 100%`, list,
        `the splits don't add up to 100% on ${list}. Could you fix them?`, "/app/catalog");
    }
    const noCode = having("isrc").filter((s) => s.status === "released");
    if (noCode.length) add("isrc_missing", `${count(noCode.length, "released song has", "released songs have")} no ISRC saved`, names(noCode.map((s) => s.title)),
      `could you add the ISRC for ${names(noCode.map((s) => s.title))}? Your distributor lists it.`, "/app/catalog");
    const unsigned = having("splits_unsigned");
    if (unsigned.length) add("splits_unsigned", `${count(unsigned.length, "song has", "songs have")} splits not signed by everyone`, names(unsigned.map((s) => s.title)),
      `the splits still need signing on ${names(unsigned.map((s) => s.title))}. Could you chase the signatures?`, "/app/catalog");
    const none = having("splits_missing");
    if (none.length) add("splits_missing", `${count(none.length, "song has", "songs have")} no splits recorded`, names(none.map((s) => s.title)),
      `could you record who owns what on ${names(none.map((s) => s.title))}? If it's all yours, record 100% to you.`, "/app/catalog");
  }

  if (Array.isArray(records.royalties)) {
    for (const f of records.royalties) {
      const detail = `Source: ${f.source}`;
      if (f.deadline) {
        const passed = f.deadline < today;
        add(passed ? "deadline_passed" : "deadline", f.title, detail,
          `your royalty check found this: ${f.title}. The deadline ${passed ? "was" : "is"} ${f.deadline}. Could you look at it?`, "/app/royalties", f.deadline);
      }
    }
    const open = records.royalties.filter((f) => !f.deadline);
    if (open.length) add("royalty_gap", `${count(open.length, "royalty gap")} to look at`, names(open.map((f) => f.title)),
      `your royalty check found ${count(open.length, "gap")}: ${names(open.map((f) => f.title))}. Could you look at ${open.length === 1 ? "it" : "them"}?`, "/app/royalties");
  }

  if (Array.isArray(records.contracts)) {
    const by = (status: string) => records.contracts === null || records.contracts === "unavailable" ? [] : records.contracts.filter((c) => c.status === status).map((c) => c.title);
    const waiting = [...by("sent"), ...by("final")];
    if (waiting.length) add("contract_unsigned", `${count(waiting.length, "contract")} waiting for a signature`, names(waiting),
      `${names(waiting)} ${waiting.length === 1 ? "is" : "are"} still unsigned. Could you follow up?`, "/app/contracts");
    const drafts = by("draft");
    if (drafts.length) add("contract_draft", `${count(drafts.length, "contract")} still in draft`, names(drafts),
      `${names(drafts)} ${drafts.length === 1 ? "is" : "are"} still in draft. Could you finish or archive ${drafts.length === 1 ? "it" : "them"}?`, "/app/contracts");
  }
  return out;
}

/** Most urgent first: passed deadlines, then the nearest, then by kind. */
export function rankActions(actions: RosterAction[]): RosterAction[] {
  return [...actions].sort((a, b) =>
    RANK[a.kind] - RANK[b.kind]
    || (a.deadline ?? "").localeCompare(b.deadline ?? "")
    || a.artist.localeCompare(b.artist));
}

/* --------------------------------- snapshot -------------------------------- */

export interface RosterArtist {
  memberId: string;
  name: string;
  email: string | null;
  scopes: RosterScope[];
  since: string | null;
  /** True when the account has more artists than seats. Their records are not read. */
  paused: boolean;
  /** Null when songs are not shared or could not be read. */
  songs: { total: number; complete: number } | null;
  unavailable: RosterScope[];
  actionCount: number;
}
export interface RosterInvite { id: string; name: string; email: string; expiresAt: string }
export interface RosterSnapshot {
  workspace: { id: string; name: string };
  seats: { limit: number; used: number };
  artists: RosterArtist[];
  invites: RosterInvite[];
  actions: RosterAction[];
}

export interface RosterMemberInput {
  memberId: string; name: string; email: string | null; scopes: RosterScope[]; since: string | null; records: RosterRecords | null;
}

export function buildSnapshot(input: {
  workspace: { id: string; name: string }; limit: number; members: RosterMemberInput[]; invites: RosterInvite[]; today: string;
}): RosterSnapshot {
  const actions: RosterAction[] = [];
  const artists = input.members.map((m): RosterArtist => {
    const mine = m.records ? artistActions({ id: m.memberId, name: m.name }, m.records, input.today) : [];
    actions.push(...mine);
    const songs = m.records && Array.isArray(m.records.catalog) ? m.records.catalog : null;
    return {
      memberId: m.memberId, name: m.name, email: m.email, scopes: m.scopes, since: m.since, paused: m.records === null,
      songs: songs ? { total: songs.length, complete: songs.filter((s) => songGaps(s).length === 0).length } : null,
      unavailable: m.records ? ROSTER_SCOPES.filter((s) => m.records![s] === "unavailable") : [],
      actionCount: mine.length,
    };
  });
  return {
    workspace: input.workspace,
    seats: { limit: input.limit, used: input.members.length + input.invites.length },
    artists, invites: input.invites, actions: rankActions(actions),
  };
}

/* ----------------------------------- CSV ----------------------------------- */

/** A cell starting with = + - @ runs as a formula in Excel. Artist-typed text must not. */
export function safeCell(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

export const ROSTER_CSV_COLUMNS = ["priority", "artist", "what_to_fix", "details", "deadline"] as const;

export function rosterCsvRows(snapshot: RosterSnapshot): Record<(typeof ROSTER_CSV_COLUMNS)[number], string>[] {
  return snapshot.actions.map((a, i) => ({
    priority: String(i + 1), artist: safeCell(a.artist), what_to_fix: safeCell(a.title), details: safeCell(a.detail), deadline: a.deadline ?? "",
  }));
}
