/**
 * Song registration with a PRO, confirmed by the artist.
 *
 * None of the US PROs has a public registration API, so Artispreneur prepares
 * the facts, the artist files on the PRO's own site, and then records the work
 * ID here. Everything stored this way is `self_report`: never shown as filed
 * or verified by Artispreneur. No passwords are ever collected.
 */
import { workKeyFor } from "@/lib/spine/types";

export const SONG_PROS = [
  { id: "ascap", name: "ASCAP", url: "https://www.ascap.com/member-access" },
  { id: "bmi_songview", name: "BMI", url: "https://www.bmi.com/login" },
] as const;

export type SongProId = (typeof SONG_PROS)[number]["id"];

export const proName = (id: string) => SONG_PROS.find((p) => p.id === id)?.name ?? id;

export interface SongFiling { trackId: string; registry: SongProId; workId: string }

export function parseFiling(body: unknown): SongFiling | { error: string } {
  const o = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const trackId = typeof o.trackId === "string" ? o.trackId.trim() : "";
  const registry = SONG_PROS.find((p) => p.id === o.registry)?.id;
  const workId = typeof o.workId === "string" ? o.workId.trim() : "";
  if (!/^[0-9a-f-]{36}$/i.test(trackId)) return { error: "Pick a song from your catalogue." };
  if (!registry) return { error: "Choose ASCAP or BMI." };
  if (!/^[A-Za-z0-9-]{4,24}$/.test(workId)) return { error: "Enter the work ID your PRO gave you (letters and numbers only)." };
  return { trackId, registry, workId };
}

export function filingRow(userId: string, title: string, f: SongFiling, today: string) {
  return {
    user_id: userId,
    track_id: f.trackId,
    work_key: workKeyFor(title),
    registry: f.registry,
    status: "registered" as const,
    source: "self_report" as const,
    external_ref: f.workId,
    lookup_date: today,
    updated_at: new Date().toISOString(),
  };
}

export interface SheetSong {
  trackId: string;
  title: string;
  isrc: string;
  writers: string;
  filings: { id: string; registry: string; workId: string; date: string }[];
}

export interface KeySheet { legalName: string; stageName: string; pro: string; ipi: string; publisher: string }

/** What to have open while filling in the PRO's own form. Missing facts say so. */
export function songPacket(sheet: KeySheet, song: Pick<SheetSong, "title" | "isrc" | "writers">): string {
  const v = (x: string) => x || "(not saved yet)";
  return [
    `Work title: ${song.title}`,
    `ISRC: ${v(song.isrc)}`,
    `Writers: ${v(song.writers || sheet.legalName)}`,
    "Writer shares: enter the shares you agreed on. They must total 100%.",
    `Your IPI: ${v(sheet.ipi)}`,
    `Publisher: ${v(sheet.publisher)}`,
  ].join("\n");
}

const cell = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;

export function keySheetCsv(sheet: KeySheet, songs: SheetSong[]): string {
  const head = [
    ["Legal name", sheet.legalName], ["Artist name", sheet.stageName], ["PRO", sheet.pro],
    ["IPI / CAE", sheet.ipi], ["Publisher", sheet.publisher], [],
    ["Song", "ISRC", "Writers", "Registered with", "Work ID", "Recorded on (you confirmed)"],
  ];
  const rows = songs.flatMap((s) =>
    (s.filings.length ? s.filings : [null]).map((f) => [
      s.title, s.isrc, s.writers, f ? proName(f.registry) : "Not recorded", f?.workId ?? "", f?.date ?? "",
    ]),
  );
  return [...head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}
