/**
 * Live verification + delivery-readiness MCP tools (no sign-in needed).
 *
 * - verify_isrc_release: live lookup against public registries (MusicBrainz
 *   ISRC/recording search, Apple Music catalog search). Read-only, open world.
 * - validate_release_pack: deterministic distributor-readiness validator.
 *
 * No auth, DB, AI or send surface. Network access is injected for tests.
 */
import { z } from "zod";
import { verifyIsrcRelease, type LookupOptions } from "@/lib/spine/musicbrainz";
import { ReleasePackSchema, validateReleasePack } from "@/lib/release/release-pack";

const noauth = [{ type: "noauth" }];
const str = { type: "string" } as const;

const shareSchema = {
  type: "object", additionalProperties: false, required: ["name", "share"],
  properties: { name: { type: "string", maxLength: 120 }, role: { type: "string", maxLength: 60 }, share: { type: "number", minimum: 0, maximum: 100 }, pro: { type: "string", maxLength: 40 }, ipi: { type: "string", maxLength: 20 } },
};

export const VERIFY_TOOLS = [
  {
    name: "verify_isrc_release",
    title: "Verify an ISRC or track live",
    description:
      "Look an ISRC (and optionally the track title and artist) up live in public recording databases: MusicBrainz by ISRC or title, and the Apple Music catalog by title and artist. " +
      "Returns what was verified live, any title mismatch, the source URLs, and which registries still need a manual check (with their public search links). " +
      "Use before delivery or when an artist asks whether a recording or ISRC is out there correctly. A miss is not proof the ISRC is wrong. Read-only; nothing is saved or sent.",
    inputSchema: {
      type: "object", additionalProperties: false,
      properties: {
        isrc: { type: "string", maxLength: 20, description: "ISRC, with or without dashes, e.g. USRC17607839." },
        title: { type: "string", maxLength: 200, description: "Track title, to cross-check the ISRC or search without one." },
        artist: { type: "string", maxLength: 200, description: "Primary artist, to narrow the title search." },
        check_store: { type: "boolean", description: "Also search the Apple Music catalog (default true when a title is given)." },
      },
    },
    outputSchema: {
      type: "object", additionalProperties: true, required: ["verdict", "summary", "verified_live", "not_verified", "limitations"],
      properties: {
        verdict: { type: "string", enum: ["verified_live", "not_found_live", "mismatch", "invalid_isrc", "lookup_error", "store_listing_only"] },
        summary: str,
        verified_live: { type: "array", items: str },
        not_verified: { type: "array", items: { type: "object", additionalProperties: true } },
        limitations: str,
      },
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
  },
  {
    name: "validate_release_pack",
    title: "Check distributor delivery readiness",
    description:
      "Validate a release pack before uploading it to a distributor: ISRC format and duplicates, UPC format, required release and track metadata, explicit flags, songwriter credits, publishing and master split totals (must equal 100%), artwork size, and release-date lead time. " +
      "Returns pass/fail checks, a fix-it checklist and a distributor-ready CSV of the metadata. Deterministic: uses only the facts supplied. Does not deliver, verify ownership or contact anyone.",
    inputSchema: {
      type: "object", additionalProperties: false, required: ["release", "tracks"],
      properties: {
        release: {
          type: "object", additionalProperties: false,
          properties: {
            title: { type: "string", maxLength: 200 }, primary_artist: { type: "string", maxLength: 200 },
            type: { type: "string", enum: ["single", "ep", "album", "mixtape"] },
            release_date: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" }, upc: { type: "string", maxLength: 20 },
            label: { type: "string", maxLength: 200 }, primary_genre: { type: "string", maxLength: 60 }, language: { type: "string", maxLength: 40 },
            copyright_line: { type: "string", maxLength: 200 }, phonographic_line: { type: "string", maxLength: 200 },
            artwork: { type: "object", additionalProperties: false, required: ["width", "height"], properties: { width: { type: "integer", minimum: 1 }, height: { type: "integer", minimum: 1 } } },
          },
        },
        tracks: {
          type: "array", minItems: 1, maxItems: 50,
          items: {
            type: "object", additionalProperties: false,
            properties: {
              title: { type: "string", maxLength: 200 }, isrc: { type: "string", maxLength: 20 },
              duration_seconds: { type: "integer", minimum: 1 }, explicit: { type: "boolean" },
              featured_artists: { type: "array", items: str, maxItems: 20 }, writers: { type: "array", items: str, maxItems: 30 },
              publishing_splits: { type: "array", items: shareSchema, maxItems: 30 }, master_splits: { type: "array", items: shareSchema, maxItems: 30 },
            },
          },
        },
        as_of: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "Planning date for the lead-time check. Defaults to today (UTC)." },
      },
    },
    outputSchema: {
      type: "object", additionalProperties: true, required: ["rubric_version", "status", "errors", "warnings", "checks", "checklist", "csv"],
      properties: {
        rubric_version: str, status: { type: "string", enum: ["ready_for_distributor", "needs_fixes", "ready_with_warnings"] },
        errors: { type: "integer" }, warnings: { type: "integer" }, checks: { type: "array", items: { type: "object", additionalProperties: true } },
        checklist: { type: "array", items: str }, csv: str,
      },
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
].map((t) => ({ ...t, annotations: { title: t.title, ...t.annotations }, securitySchemes: noauth, _meta: { securitySchemes: noauth } }));

export const VERIFY_TOOL_NAMES = VERIFY_TOOLS.map((t) => t.name);

const VerifyArgs = z.object({
  isrc: z.string().trim().max(20).optional(),
  title: z.string().trim().max(200).optional(),
  artist: z.string().trim().max(200).optional(),
  check_store: z.boolean().optional(),
}).strict().refine((a) => Boolean(a.isrc || a.title), { message: "Send an isrc, a title, or both." });

function result(value: Record<string, unknown>, isError = false) {
  return { content: [{ type: "text", text: JSON.stringify(value) }], structuredContent: value, isError };
}

function fieldErrors(error: z.ZodError): string {
  return error.issues.slice(0, 5).map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; ");
}

export async function callVerifyTool(name: string, args: unknown, opts: LookupOptions & { today?: string } = {}) {
  if (name === "verify_isrc_release") {
    const parsed = VerifyArgs.safeParse(args ?? {});
    if (!parsed.success) return result({ error: `Invalid arguments: ${fieldErrors(parsed.error)}` }, true);
    const out = await verifyIsrcRelease(parsed.data, opts);
    return result(out as unknown as Record<string, unknown>);
  }
  if (name === "validate_release_pack") {
    const parsed = ReleasePackSchema.safeParse(args ?? {});
    if (!parsed.success) return result({ error: `Invalid release pack: ${fieldErrors(parsed.error)}` }, true);
    return result(validateReleasePack(parsed.data, opts.today) as unknown as Record<string, unknown>);
  }
  throw new Error("unknown_tool");
}
