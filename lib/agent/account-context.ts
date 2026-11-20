/**
 * The per-request ACCOUNT CONTEXT block for Ask Artie: today's date, plan,
 * profile and roadmap, from the database. Placed near the top of the system
 * prompt so it isn't buried under the skill index. Pure and testable.
 */
import { formatIntakeForSystem, type IntakeProfile } from "@/lib/intake";
import { formatRoadmapForSystem, type Roadmap } from "@/lib/roadmap";

export interface AccountContextInput {
  today: Date;
  timeZone?: unknown;
  planName: string;
  profile: IntakeProfile | null;
  roadmap: Roadmap | null;
  catalogTrackCount?: number;
  unavailable?: string[];
  /** Writes Artie proposed that are waiting for the artist's yes (agent_proposals). */
  pending?: { action: string; payload: unknown; summary: string }[];
}

export const GROUNDING_RULES = `GROUNDING (non-negotiable):
- Never invent the user's roadmap, profile, catalog, contacts, plan or any other account data. Use the ACCOUNT CONTEXT below or call get_roadmap / get_profile for live data.
- If data is missing or unavailable, say so plainly and point to where to add it (e.g. /intake for the profile, /app/catalog/upload for tracks).
- "Roadmap" always means the ARTIST ROADMAP below (the one on /app/home). Submissions, contacts and project tasks are different things.`;

export function isoDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function buildAccountContext(i: AccountContextInput): string {
  let zone: string | null = null;
  if (typeof i.timeZone === "string" && i.timeZone.length <= 100) {
    try { new Intl.DateTimeFormat("en-US", { timeZone: i.timeZone }).format(i.today); zone = i.timeZone; } catch { /* unknown zone: do not guess local dates */ }
  }
  const timeZone = zone ?? "UTC";
  const weekday = i.today.toLocaleDateString("en-US", { weekday: "long", timeZone });
  const dateParts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(i.today);
  const part = (type: string) => dateParts.find(p => p.type === type)?.value;
  const day = `${part("year")}-${part("month")}-${part("day")}`;
  const parts = [
    `ACCOUNT CONTEXT (live data for this signed-in artist):`,
    `- Today: ${weekday}, ${day} (${timeZone}). ${zone ? "Browser-reported timezone; explicit request/venue timezone takes precedence. Use this local date for relative horizons and calculate date arithmetic." : "Server reference only. Artist timezone is unknown: do not turn relative horizons into exact local dates; use Week 1/Day 1 or ask for timezone."}`,
    `- Current instant: ${i.today.toISOString()}. If an explicit request timezone differs from the browser timezone, calculate its local date from this instant before resolving today/tomorrow.`,
    `- Plan: ${i.planName}.`,
  ];
  if (Number.isSafeInteger(i.catalogTrackCount) && i.catalogTrackCount! >= 0 && !i.unavailable?.includes("catalog")) parts.push(`- Catalog: ${i.catalogTrackCount} saved track record(s), account-wide. This is a record count, not proof of audio, rights, release or workspace isolation. Use /app/catalog for details.`);
  if (!i.profile) {
    parts.push("- Profile: NOT COMPLETE. The intake questionnaire hasn't been finished, so you don't know their name, genre, city or goals. Say so and link /intake; don't guess.");
  }
  if (i.unavailable?.length) {
    parts.push(`- Couldn't load right now: ${i.unavailable.join(", ")}. Say so if it matters; don't fill the gap.`);
  }
  if (i.pending?.length) {
    parts.push(
      "- Waiting for the artist's yes (nothing changed yet). If their latest message clearly agrees, repeat the SAME tool call with these exact arguments plus confirm=true; if it doesn't, don't run it:\n" +
        i.pending.map((p) => `  - ${p.summary} → ${p.action} ${JSON.stringify(p.payload)}`).join("\n"),
    );
  }
  return [
    "\n\n" + GROUNDING_RULES,
    parts.join("\n"),
    i.roadmap ? formatRoadmapForSystem(i.roadmap) : "ARTIST ROADMAP: unavailable right now. Don't describe one; point to /app/home.",
    i.profile ? formatIntakeForSystem(i.profile).trim() : "",
  ].filter(Boolean).join("\n\n");
}

/** Explicit separate-case requests must not inherit the signed-in artist's facts. */
export function isSeparateArtistCase(messages: readonly {role:string;content:string}[]): boolean {
  return messages.some(m => m.role === "user" && /\b(?:fictional|synthetic|hypothetical)\b|\bseparate (?:client|artist|case)\b|\bunrelated to (?:this|the|my) account\b/i.test(m.content));
}
