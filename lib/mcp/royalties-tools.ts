/**
 * Royalties MCP tools (pure part, testable without Next): definitions and the
 * dispatcher. The server lives in lib/mcp/royalties.ts at /mcp/royalties.
 *
 * Design rule: these tools never accept or return an SSN/TIN or a card
 * number. Any argument that looks like one is refused before parsing, and the
 * tools can plan a run but never confirm or execute it. Confirmation happens
 * only in the artist's signed-in browser (/app/royalties/runs/<id>).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { looksSensitive } from "../secure/redact";
import { DESTINATIONS, apiSummary } from "../royalties/destinations";

const read = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

export const ROYALTIES_TOOLS = [
  {
    name: "list_royalty_destinations",
    title: "Where to register and claim royalties",
    description: "BMI, ASCAP, SESAC, GMR, The MLC, SoundExchange, publisher administrators and the IRS EIN assistant: what each collects, who can join, and the honest API status (most have no public registration API). No account data.",
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
    annotations: { title: "Where to register and claim royalties", ...read },
  },
  {
    name: "plan_royalty_registration",
    title: "Plan a PRO / MLC / SoundExchange registration",
    description: "Create a portal fill plan for the signed-in artist. Pass only non-sensitive profile fields. NEVER pass a Social Security number, ITIN, EIN or card number: the artist adds those in Artispreneur's secure form, and must review and confirm the plan in the app before anything is submitted. Returns a review link.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["destination", "purpose"],
      properties: {
        destination: { type: "string", enum: DESTINATIONS.map((d) => d.id) },
        purpose: { type: "string", enum: ["writer_registration", "publisher_registration", "work_registration", "claim", "ein", "llc_formation"] },
        llc: { type: "object", additionalProperties: false, properties: { state: { type: "string", maxLength: 40 }, name: { type: "string", maxLength: 120 }, registeredAgent: { type: "string", maxLength: 120 } } },
        profile: { type: "object", additionalProperties: { type: "string", maxLength: 200 } },
        work: { type: "object" },
      },
    },
    annotations: { title: "Plan a registration", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
  {
    name: "sweep_catalog",
    title: "Sweep catalog for missing royalty claims",
    description: "Check every track in the signed-in artist's catalog against free public sources (MusicBrainz live, no key). Returns per-work found / missing / no-ISRC status and saves findings for works not in the public database, with hand-check links for ASCAP/BMI Songview, The MLC and SoundExchange (no free public API). Never pass tax IDs or card numbers.",
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
    annotations: { title: "Sweep catalog for missing royalty claims", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
  },
  {
    name: "list_royalty_runs",
    title: "My royalty registration runs",
    description: "The signed-in artist's planned, paused and completed royalty runs with status and review links. Secrets are never included.",
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
    annotations: { title: "My royalty runs", ...read },
  },
] as const;

function deepStrings(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => deepStrings(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => deepStrings(x, out));
  return out;
}

export function containsSensitive(args: unknown): boolean {
  return deepStrings(args).some((s) => looksSensitive(s));
}

const REFUSAL = "Refused: that input looks like a tax ID or card number. Those go only in Artispreneur's secure form (https://www.artispreneur.com/app/royalties), never through chat or MCP.";

function result(structured: Record<string, unknown>, isError = false) {
  return { content: [{ type: "text", text: JSON.stringify(structured) }], structuredContent: structured, ...(isError ? { isError: true } : {}) };
}

export interface RoyaltiesToolDeps {
  sb: SupabaseClient | null;
  createRun: (sb: SupabaseClient, userId: string, input: unknown) => Promise<{ ok: boolean; error?: string; run?: unknown; missing?: string[] }>;
  listRuns: (sb: SupabaseClient, userId: string) => Promise<unknown[]>;
  sweep: (sb: SupabaseClient, userId: string) => Promise<unknown>;
}

export async function callRoyaltiesTool(userId: string, name: string, args: unknown, deps: RoyaltiesToolDeps) {
  if (containsSensitive(args)) return result({ error: REFUSAL }, true);
  if (name === "list_royalty_destinations") {
    return result({ destinations: DESTINATIONS.map((d) => ({ id: d.id, name: d.name, stream: d.stream, roles: d.roles, invite_only: d.inviteOnly, api_status: d.api.status, api: apiSummary(d), fee_note: d.feeNote, signup_url: d.signupUrl })) });
  }
  if (!deps.sb) return result({ error: "Account storage is unavailable." }, true);
  if (name === "plan_royalty_registration") {
    const r = await deps.createRun(deps.sb, userId, args);
    return r.ok ? result({ run: r.run, missing: r.missing ?? [], next_step: "Open the review link, add your tax ID in the secure form if asked, check every field and confirm. Nothing is submitted until you do." }) : result({ error: r.error ?? "Couldn't plan this." }, true);
  }
  if (name === "list_royalty_runs") return result({ runs: await deps.listRuns(deps.sb, userId) });
  if (name === "sweep_catalog") return result({ sweep: await deps.sweep(deps.sb, userId), next_step: "Works marked missing need a hand check at the manual_checks links; those registries have no free public API." });
  throw new Error("unknown_tool");
}
