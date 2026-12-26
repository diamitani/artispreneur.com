/**
 * Signed-in executor tools for the live MCP server (pure part).
 *
 * These are the approval-gated writes the in-app agent already performs,
 * exposed to external agents (Claude, ChatGPT, Grok, Cursor, custom
 * harnesses) on /mcp and /mcp/account:
 *
 *   save_deliverable      save a document into the artist's Library (desk_items)
 *   upsert_catalog_track  add or update a track in the catalog (catalog_tracks)
 *   build_epk             run the in-app EPK builder / validator (epk_packages)
 *   queue_action_draft    queue an outreach email as a pending agent_actions
 *                         approval card; it runs only after the artist presses
 *                         Approve in the app
 *   list_royalty_destinations / plan_royalty_registration / list_royalty_runs
 *                         the royalties tools from ./royalties-tools
 *
 * Rules: every write is scoped to the bearer's user id, reuses the in-app
 * domain logic and tier checks through injected deps (./executor-server wires
 * the real ones), stores artist-supplied facts only, and never sends,
 * publishes, files, signs or spends. This module has no DB, network or
 * Next.js imports so it is unit-testable with fakes.
 */
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DESK_KINDS, ITEM_TYPE_IDS, type DeskKind, type ItemType } from "@/lib/desks/config";
import { normalizeIsrc } from "@/lib/royalty-check/check";
import { catalogMetadataChecklist } from "@/lib/catana/metadata-checklist";
import type { SkillAccess } from "@/lib/skills/access-rules";
import { parseFiling, type SongFiling } from "@/lib/royalties/song-registry";
import { ROYALTIES_TOOLS, callRoyaltiesTool, containsSensitive, type RoyaltiesToolDeps } from "./royalties-tools";

export const SITE = "https://www.artispreneur.com";
export const PRICING_URL = `${SITE}/pricing`;
export const MAX_DELIVERABLE_CHARS = 20_000;
/** Outreach drafts are limited to these Composio Gmail actions. */
export const DRAFT_ACTIONS = { send_email: "GMAIL_SEND_EMAIL", create_gmail_draft: "GMAIL_CREATE_EMAIL_DRAFT" } as const;

const oauth = [{ type: "oauth2", scopes: ["openid", "email", "profile"] }];
const write = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };
const read = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const str = { type: "string" } as const;
const loose = (required: string[], properties: Record<string, unknown> = {}) => ({ type: "object", additionalProperties: true, required, properties });

const EPK_TEMPLATES = ["kit", "one_sheeter", "general", "booking", "media", "brand"] as const;
const EPK_VARIANTS = ["general", "booking", "partnerships", "festival", "release_campaign"] as const;

const EXECUTOR_DEFS = [
  {
    name: "save_deliverable",
    title: "Save to my Library",
    description:
      "Save a finished document (bio, plan, rollout, pitch, press release, EPK copy, split sheet, release pack checklist, budget, contract draft...) into the signed-in artist's Library as a draft they can edit in the app. " +
      "Use the artist's own facts only and mark gaps [CONFIRM]. Ask the user before calling. Saving never shares, posts or emails anything. If you pass a paid skill slug, the skill's access rules apply.",
    inputSchema: {
      type: "object", additionalProperties: false, required: ["type", "title", "body"],
      properties: {
        type: { type: "string", enum: [...ITEM_TYPE_IDS], description: "Library item type. Split sheets: contract. Release packs: checklist. Generic: doc." },
        title: { type: "string", minLength: 1, maxLength: 200 },
        body: { type: "string", minLength: 1, maxLength: MAX_DELIVERABLE_CHARS, description: "Markdown body." },
        desk: { type: "string", enum: [...DESK_KINDS], description: "Which agent's desk keeps it (default main)." },
        skill: { type: "string", maxLength: 80, description: "Optional public skill slug this deliverable came from (from find_skills)." },
      },
    },
    outputSchema: loose(["saved"], { saved: { type: "boolean" }, item_id: str, library_url: str }),
    annotations: write,
  },
  {
    name: "upsert_catalog_track",
    title: "Add or update a catalog track",
    description:
      "Add a track to the signed-in artist's catalog, or update one (matched by track_id, else by ISRC). Stores title, ISRC, BPM, key, genre, status, release date, store links and split notes exactly as supplied and returns the metadata checklist. " +
      "Ask the user before calling. Saved values are declarations: rights stay unverified and nothing is delivered to a store.",
    inputSchema: {
      type: "object", additionalProperties: false,
      properties: {
        track_id: { type: "string", format: "uuid", description: "Update this track (from list_catalog)." },
        title: { type: "string", minLength: 1, maxLength: 200, description: "Required when adding a new track." },
        artist: { type: "string", maxLength: 200 },
        isrc: { type: "string", maxLength: 20 },
        status: { type: "string", enum: ["draft", "unreleased", "released"] },
        bpm: { type: "integer", minimum: 30, maximum: 300 },
        musical_key: { type: "string", maxLength: 20 },
        primary_genre: { type: "string", maxLength: 50 },
        release_date: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
        dsp_urls: { type: "object", additionalProperties: { type: "string", maxLength: 500 }, description: "Store links keyed by platform, e.g. {\"spotify\": \"https://open.spotify.com/track/...\"}." },
        split_notes: { type: "string", maxLength: 2000, description: "Who owns what, in the artist's words. Not a signed split sheet." },
        credits: { type: "string", maxLength: 1000 },
      },
    },
    outputSchema: loose(["saved"], { saved: { type: "boolean" }, action: { type: "string", enum: ["created", "updated"] }, track: { type: "object" } }),
    annotations: { ...write, idempotentHint: true },
  },
  {
    name: "build_epk",
    title: "Build or validate my EPK",
    description:
      "mode build (default): run Artispreneur's EPK builder for the signed-in artist from their supplied facts and save the kit to their account (HTML views, print layout, markdown, discography CSV), returning readiness, gates, claims audit and preview links. " +
      "mode validate: check an EPK draft against an audience variant's required content and the claim policy, without saving. Never invent releases, numbers, quotes or shows. EPK access rules apply.",
    inputSchema: {
      type: "object", additionalProperties: false,
      properties: {
        mode: { type: "string", enum: ["build", "validate"] },
        template: { type: "string", enum: [...EPK_TEMPLATES] },
        artistName: str, genreMain: str, emailAddress: { type: "string", description: "Real booking email (required to build)." },
        currentCity: str, yearStarted: str, tagline: str, artistIdentity: str, draftBio: str, influences: str, performances: str,
        spotifyLink: str, appleMusicLink: str, youtubeLink: str, instagramLink: str, tiktokLink: str, website: str, heroImageUrl: str,
        releases: { type: "array", maxItems: 30, items: { type: "object", additionalProperties: false, required: ["title"], properties: { title: str, type: str, year: str, date: str, label: str, url: str } } },
        pressQuotes: { type: "array", maxItems: 10, items: { type: "object", additionalProperties: false, required: ["quote", "outlet"], properties: { quote: str, outlet: str, url: str } } },
        shows: { type: "array", maxItems: 30, items: { type: "object", additionalProperties: false, required: ["date", "venue"], properties: { date: str, venue: str, city: str, url: str } } },
        highlights: { type: "array", maxItems: 8, items: { type: "object", additionalProperties: false, required: ["value", "label"], properties: { value: str, label: str } } },
        variant: { type: "string", enum: [...EPK_VARIANTS], description: "validate mode: audience variant." },
        draft: { type: "string", maxLength: MAX_DELIVERABLE_CHARS, description: "validate mode: the EPK draft text." },
        sources_provided: { type: "array", items: str, maxItems: 30, description: "validate mode: claims the artist has a source for." },
      },
    },
    outputSchema: loose([], { saved: { type: "boolean" }, epk_id: str, verdict: str }),
    annotations: write,
  },
  {
    name: "queue_action_draft",
    title: "Queue an outreach email for approval",
    description:
      "Put an outreach email (booking pitch, playlist or press pitch, follow-up) into the signed-in artist's approval queue through their connected Gmail. " +
      "It is only a pending approval card: nothing goes out until the artist reviews the exact recipient, subject and body in Artispreneur and presses Approve. Ask the user before calling, and never queue the same email twice.",
    inputSchema: {
      type: "object", additionalProperties: false, required: ["to", "subject", "body", "summary"],
      properties: {
        to: { type: "string", maxLength: 200, description: "Recipient email address the artist supplied." },
        subject: { type: "string", minLength: 1, maxLength: 200 },
        body: { type: "string", minLength: 1, maxLength: 10_000 },
        summary: { type: "string", minLength: 3, maxLength: 200, description: "One plain line the artist approves, e.g. 'Booking pitch to Sam at The Hideout'." },
        kind: { type: "string", enum: Object.keys(DRAFT_ACTIONS), description: "send_email (default): approving sends it. create_gmail_draft: approving only creates a Gmail draft." },
        contact_id: { type: "string", format: "uuid", description: "CRM contact (from list_contacts) to move to 'pitched' after an approved send." },
        connected_account_id: { type: "string", maxLength: 200, description: "Which connected Gmail account, when the artist has more than one." },
      },
    },
    outputSchema: loose([], { needs_approval: { type: "boolean" }, action_id: str, review_url: str }),
    annotations: write,
  },
  {
    name: "list_song_registrations",
    title: "Show my key sheet and song registrations",
    description:
      "The signed-in artist's key sheet (legal name, artist name, PRO, IPI, publisher) and each catalogue song with the PRO work IDs the artist has recorded. " +
      "Work IDs are the artist's own confirmation; Artispreneur does not file or verify them. No passwords are stored or returned.",
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
    outputSchema: loose(["key_sheet", "songs"], { key_sheet: { type: "object" }, songs: { type: "array", items: { type: "object" } }, app_url: str }),
    annotations: read,
  },
  {
    name: "record_song_registration",
    title: "Record a PRO work ID",
    description:
      "Save the work ID ASCAP or BMI gave the artist for one of their catalogue songs, after the artist registered it on the PRO's own site. Ask the user before calling and never invent an ID. " +
      "This only records the ID on the artist's key sheet. Nothing is filed and no society is contacted.",
    inputSchema: {
      type: "object", additionalProperties: false, required: ["track_id", "pro", "work_id"],
      properties: {
        track_id: { type: "string", description: "Song id from list_song_registrations or list_catalog." },
        pro: { type: "string", enum: ["ascap", "bmi"] },
        work_id: { type: "string", minLength: 4, maxLength: 24, description: "Exactly as the PRO shows it." },
      },
    },
    outputSchema: loose([], { saved: { type: "boolean" }, song: str, note: str }),
    annotations: write,
  },
];

const ROYALTY_OUTPUTS: Record<string, unknown> = {
  list_royalty_destinations: loose(["destinations"], { destinations: { type: "array", items: { type: "object" } } }),
  plan_royalty_registration: loose([], { run: { type: "object" }, missing: { type: "array", items: str }, next_step: str }),
  list_royalty_runs: loose(["runs"], { runs: { type: "array", items: { type: "object" } } }),
  sweep_catalog: loose(["sweep"], { sweep: { type: "object" }, next_step: str }),
};

/** Signed-in tools: executor writes, key sheet and royalties tools. */
export const EXECUTOR_TOOLS = [
  ...EXECUTOR_DEFS.map((t) => ({ ...t, annotations: { title: t.title, ...t.annotations } })),
  ...ROYALTIES_TOOLS.map((t) => ({ name: t.name, title: t.title, description: t.description, inputSchema: t.inputSchema, outputSchema: ROYALTY_OUTPUTS[t.name], annotations: { ...t.annotations, title: t.title } })),
].map((t) => ({ ...t, securitySchemes: oauth, _meta: { securitySchemes: oauth } }));

export const EXECUTOR_TOOL_NAMES = EXECUTOR_TOOLS.map((t) => t.name);
export const EXECUTOR_WRITE_NAMES = ["save_deliverable", "upsert_catalog_track", "build_epk", "queue_action_draft", "plan_royalty_registration", "sweep_catalog", "record_song_registration"];

/* --------------------------------- deps ---------------------------------- */

export interface CatalogRow {
  id: string;
  title: string;
  isrc: string | null;
  status: string;
  bpm: number | null;
  musical_key: string | null;
  primary_genre: string | null;
  lyrics?: string | null;
  audio_file_url?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface ExecutorDeps {
  /** Per-user write budget; false = rate limited. */
  allowWrite: () => Promise<boolean>;
  getSkillAccess: () => Promise<Record<string, SkillAccess>>;
  chargeSkill: (slug: string, access: Record<string, SkillAccess>) => Promise<{ ok: boolean }>;
  skillExists: (slug: string) => boolean;
  deskIdFor: (kind: DeskKind) => Promise<string | null>;
  saveItem: (args: { deskId: string; type: ItemType; title: string; body: string; payload?: Record<string, unknown> }) => Promise<string | null>;
  catalogScopeError: () => Promise<{ error: string; code?: string } | null>;
  findTrack: (by: { id?: string; isrc?: string }) => Promise<CatalogRow | null>;
  insertTrack: (row: Record<string, unknown>) => Promise<CatalogRow | null>;
  updateTrack: (id: string, updates: Record<string, unknown>) => Promise<CatalogRow | null>;
  buildEpk: (args: Record<string, unknown>, access: Record<string, SkillAccess>) => Promise<Record<string, unknown>>;
  validateEpk: (args: { variant: string; draft: string; sources_provided: string[] }) => Promise<Record<string, unknown>>;
  listGmailAccounts: () => Promise<{ configured: boolean; accounts: { id: string; alias: string | null }[]; error?: string }>;
  contactOwned: (contactId: string) => Promise<boolean>;
  createPendingAction: (input: { toolSlug: string; toolkitSlug: string; summary: string; args: Record<string, unknown>; connectedAccountId: string; contactId: string | null }) => Promise<{ ok: true; id: string } | { ok: false; error: string }>;
  songs: {
    list: () => Promise<{ key_sheet: Record<string, string>; songs: Record<string, unknown>[] } | null>;
    record: (filing: SongFiling) => Promise<{ ok: true; title: string } | { ok: false; error: string }>;
  };
  royalties: { sb: SupabaseClient | null; createRun: RoyaltiesToolDeps["createRun"]; listRuns: RoyaltiesToolDeps["listRuns"]; sweep: RoyaltiesToolDeps["sweep"] };
}

/* ------------------------------- arguments -------------------------------- */

const httpsUrl = z.string().trim().max(500).refine((u) => {
  try { return new URL(u).protocol === "https:"; } catch { return false; }
}, "Use a full https:// link");
const emailRe = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

const argSchemas = {
  list_song_registrations: z.object({}).strict(),
  record_song_registration: z.object({ track_id: z.string().uuid(), pro: z.enum(["ascap", "bmi"]), work_id: z.string().trim().max(40) }).strict(),
  save_deliverable: z.object({
    type: z.enum(ITEM_TYPE_IDS as [ItemType, ...ItemType[]]),
    title: z.string().trim().min(1).max(200),
    body: z.string().trim().min(1).max(MAX_DELIVERABLE_CHARS),
    desk: z.enum(DESK_KINDS).optional(),
    skill: z.string().trim().max(80).optional(),
  }).strict(),
  upsert_catalog_track: z.object({
    track_id: z.string().uuid().optional(),
    title: z.string().trim().min(1).max(200).optional(),
    artist: z.string().trim().max(200).optional(),
    isrc: z.string().trim().max(20).optional(),
    status: z.enum(["draft", "unreleased", "released"]).optional(),
    bpm: z.number().int().min(30).max(300).optional(),
    musical_key: z.string().trim().max(20).optional(),
    primary_genre: z.string().trim().max(50).optional(),
    release_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    dsp_urls: z.record(z.string().trim().min(1).max(40), httpsUrl).optional(),
    split_notes: z.string().trim().max(2000).optional(),
    credits: z.string().trim().max(1000).optional(),
  }).strict(),
  build_epk: z.object({
    mode: z.enum(["build", "validate"]).optional(),
    variant: z.enum(EPK_VARIANTS).optional(),
    draft: z.string().max(MAX_DELIVERABLE_CHARS).optional(),
    sources_provided: z.array(z.string().max(300)).max(30).optional(),
  }).passthrough(),
  queue_action_draft: z.object({
    to: z.string().trim().max(200).refine((v) => emailRe.test(v), "Use one valid email address"),
    subject: z.string().trim().min(1).max(200),
    body: z.string().trim().min(1).max(10_000),
    summary: z.string().trim().min(3).max(200),
    kind: z.enum(Object.keys(DRAFT_ACTIONS) as [keyof typeof DRAFT_ACTIONS, ...(keyof typeof DRAFT_ACTIONS)[]]).optional(),
    contact_id: z.string().uuid().optional(),
    connected_account_id: z.string().trim().max(200).optional(),
  }).strict(),
};

function result(value: Record<string, unknown>, isError = false) {
  return { content: [{ type: "text", text: JSON.stringify(value) }], structuredContent: value, isError };
}

function invalid(error: z.ZodError) {
  return result({ error: `Invalid arguments: ${error.issues.slice(0, 5).map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; ")}` }, true);
}

function lockedResult(skill: string) {
  return result({
    saved: false,
    locked: true,
    skill,
    unlock_url: `${SITE}/services/${skill}`,
    plans_url: PRICING_URL,
    note: "This skill is locked on the artist's plan. All-Access ($20/month) unlocks every skill; Pro ($200/month) adds higher limits. Tell the artist; do not present the work as saved.",
  }, true);
}

const RATE_LIMITED = { error: "Too many account writes in a short time. Wait a minute and try again." };

function trackView(row: CatalogRow) {
  return { id: row.id, title: row.title, isrc: row.isrc, status: row.status, bpm: row.bpm, musical_key: row.musical_key, primary_genre: row.primary_genre };
}

/* -------------------------------- dispatch -------------------------------- */

export async function callExecutorTool(userId: string, name: string, args: unknown, deps: ExecutorDeps) {
  if (ROYALTIES_TOOLS.some((t) => t.name === name)) {
    if (name === "plan_royalty_registration" && !(await deps.allowWrite())) return result(RATE_LIMITED, true);
    return callRoyaltiesTool(userId, name, args ?? {}, deps.royalties);
  }
  if (!Object.prototype.hasOwnProperty.call(argSchemas, name)) throw new Error("unknown_tool");
  if (name === "record_song_registration") {
    const parsed = argSchemas.record_song_registration.safeParse(args ?? {});
    if (!parsed.success) return invalid(parsed.error);
    const a = parsed.data;
    // Work IDs are often nine digits, so the generic tax-ID screen below would refuse real ones. A dashed SSN is still refused.
    if (/^\d{3}-\d{2}-\d{4}$/.test(a.work_id)) return result({ saved: false, error: "That looks like a tax ID, not a work ID. Nothing was saved." }, true);
    const filing = parseFiling({ trackId: a.track_id, registry: a.pro === "bmi" ? "bmi_songview" : "ascap", workId: a.work_id });
    if ("error" in filing) return result({ saved: false, error: filing.error }, true);
    if (!(await deps.allowWrite())) return result(RATE_LIMITED, true);
    const scope = await deps.catalogScopeError();
    if (scope) return result({ saved: false, error: scope.error }, true);
    const out = await deps.songs.record(filing);
    if (!out.ok) return result({ saved: false, error: out.error }, true);
    return result({ saved: true, song: out.title, note: "Recorded on the artist's key sheet as their own confirmation. Nothing was filed with the PRO." });
  }

  if (containsSensitive(args)) {
    return result({ error: "Refused: that input looks like a tax ID or card number. Those go only in Artispreneur's secure forms, never through chat or MCP." }, true);
  }

  if (name === "list_song_registrations") {
    const parsed = argSchemas.list_song_registrations.safeParse(args ?? {});
    if (!parsed.success) return invalid(parsed.error);
    const found = await deps.songs.list();
    if (!found) return result({ error: "Your songs could not be loaded. Try again." }, true);
    return result({ ...found, app_url: `${SITE}/app/catalog/registration` });
  }

  if (name === "save_deliverable") {
    const parsed = argSchemas.save_deliverable.safeParse(args ?? {});
    if (!parsed.success) return invalid(parsed.error);
    if (!(await deps.allowWrite())) return result(RATE_LIMITED, true);
    const a = parsed.data;
    let charged: { slug: string; access: Record<string, SkillAccess> } | null = null;
    if (a.skill) {
      if (!deps.skillExists(a.skill)) return result({ saved: false, error: "Unknown skill slug. Use find_skills, or omit skill." }, true);
      const access = await deps.getSkillAccess();
      if ((access[a.skill] ?? "locked") === "locked") return lockedResult(a.skill);
      charged = { slug: a.skill, access };
    }
    const deskId = await deps.deskIdFor(a.desk ?? "main");
    if (!deskId) return result({ saved: false, error: "Your Library is unavailable right now. Nothing was saved." }, true);
    if (charged) {
      const ok = await deps.chargeSkill(charged.slug, charged.access);
      if (!ok.ok) return lockedResult(charged.slug);
    }
    const id = await deps.saveItem({ deskId, type: a.type, title: a.title, body: a.body, payload: { source: "mcp", ...(a.skill ? { skill: a.skill } : {}) } });
    if (!id) return result({ saved: false, error: "Could not save to your Library. Nothing was saved." }, true);
    return result({ saved: true, item_id: id, type: a.type, title: a.title, status: "draft", library_url: `${SITE}/app/library`, note: "Saved as a draft in the artist's Library. Nothing was shared or sent." });
  }

  if (name === "upsert_catalog_track") {
    const parsed = argSchemas.upsert_catalog_track.safeParse(args ?? {});
    if (!parsed.success) return invalid(parsed.error);
    const a = parsed.data;
    let isrc: string | undefined;
    if (a.isrc !== undefined && a.isrc !== "") {
      isrc = normalizeIsrc(a.isrc);
      if (!isrc) return result({ saved: false, error: "That ISRC is not valid. Use 12 characters: CC-XXX-YY-NNNNN." }, true);
    }
    if (!(await deps.allowWrite())) return result(RATE_LIMITED, true);
    const scope = await deps.catalogScopeError();
    if (scope) return result({ saved: false, ...scope }, true);

    const existing = a.track_id ? await deps.findTrack({ id: a.track_id }) : isrc ? await deps.findTrack({ isrc }) : null;
    if (a.track_id && !existing) return result({ saved: false, error: "Track not found in your catalog." }, true);
    if (!existing && !a.title) return result({ saved: false, error: "A title is required to add a new track." }, true);

    const meta: Record<string, unknown> = { ...((existing?.metadata as Record<string, unknown> | null) ?? {}) };
    if (a.artist !== undefined) meta.artist = a.artist;
    if (a.release_date !== undefined) meta.release_date = a.release_date;
    if (a.split_notes !== undefined) meta.split_notes = a.split_notes;
    if (a.credits !== undefined) meta.credits = a.credits;
    if (a.dsp_urls !== undefined) meta.dsp_links = { ...((meta.dsp_links as Record<string, string> | undefined) ?? {}), ...a.dsp_urls };
    meta.rights = { ...((meta.rights as Record<string, unknown> | undefined) ?? {}), status: "unverified" };
    meta.last_source = "mcp";
    delete meta.ai_evaluation;

    const title = a.title ?? existing?.title ?? "";
    const checklist = catalogMetadataChecklist({
      title,
      artist: (meta.artist as string | undefined) ?? null,
      isrc: isrc ?? existing?.isrc ?? null,
      hasAudio: Boolean(existing?.audio_file_url),
      lyrics: existing?.lyrics ?? null,
      bpm: a.bpm ?? existing?.bpm ?? null,
      musicalKey: a.musical_key ?? existing?.musical_key ?? null,
      publishing: (meta.publishing_splits as never[]) ?? [],
      master: (meta.master_splits as never[]) ?? [],
    });
    meta.split_validation = checklist.validation;
    meta.metadata_checklist = { method: checklist.method, recommendations: checklist.recommendations };

    const fields: Record<string, unknown> = {
      ...(a.title !== undefined ? { title: a.title } : {}),
      ...(isrc !== undefined ? { isrc } : {}),
      ...(a.status !== undefined ? { status: a.status } : {}),
      ...(a.bpm !== undefined ? { bpm: a.bpm } : {}),
      ...(a.musical_key !== undefined ? { musical_key: a.musical_key } : {}),
      ...(a.primary_genre !== undefined ? { primary_genre: a.primary_genre } : {}),
      ...(a.dsp_urls !== undefined ? { dsp_links: meta.dsp_links } : {}),
      completeness_score: checklist.completeness,
      sync_ready: false,
      copyright_alert: null,
      metadata: meta,
    };
    const row = existing
      ? await deps.updateTrack(existing.id, fields)
      : await deps.insertTrack({ title, status: a.status ?? "draft", isrc: isrc ?? null, bpm: a.bpm ?? null, musical_key: a.musical_key ?? null, primary_genre: a.primary_genre ?? null, ...fields });
    if (!row) return result({ saved: false, error: "The catalog did not confirm the save. Nothing changed." }, true);
    return result({
      saved: true,
      action: existing ? "updated" : "created",
      track: trackView(row),
      metadata_checklist: { completeness: checklist.completeness, recommendations: checklist.recommendations },
      catalog_url: `${SITE}/app/catalog`,
      note: "Saved as declared by the artist. Rights stay unverified; nothing was delivered to a store. Use verify_isrc_release to check the ISRC live.",
    });
  }

  if (name === "build_epk") {
    const parsed = argSchemas.build_epk.safeParse(args ?? {});
    if (!parsed.success) return invalid(parsed.error);
    const { mode, variant, draft, sources_provided, ...rest } = parsed.data as Record<string, unknown> & z.infer<typeof argSchemas.build_epk>;
    if (mode === "validate") {
      if (!variant || !draft) return result({ error: "validate mode needs variant and draft." }, true);
      const out = await deps.validateEpk({ variant, draft, sources_provided: sources_provided ?? [] });
      return result({ mode: "validate", saved: false, ...out });
    }
    if (!(await deps.allowWrite())) return result(RATE_LIMITED, true);
    const access = await deps.getSkillAccess();
    if ((access["create-an-epk"] ?? "locked") === "locked") return lockedResult("create-an-epk");
    let out: Record<string, unknown>;
    try {
      out = await deps.buildEpk(rest, access);
    } catch (e) {
      return result({ saved: false, error: e instanceof Error && e.message.startsWith("Invalid EPK input") ? e.message : "The EPK builder failed. Nothing was saved." }, true);
    }
    if (out.locked) return lockedResult("create-an-epk");
    const absolute = (u: unknown) => (typeof u === "string" && u.startsWith("/") ? `${SITE}${u}` : u);
    const pressPdf = out.press_pdf as Record<string, unknown> | undefined;
    return result({
      mode: "build",
      ...out,
      ...(out.live_preview_url ? { live_preview_url: absolute(out.live_preview_url) } : {}),
      ...(pressPdf ? { press_pdf: { ...pressPdf, download_url: absolute(pressPdf.download_url) } } : {}),
    }, out.saved !== true);
  }

  // queue_action_draft
  const parsed = argSchemas.queue_action_draft.safeParse(args ?? {});
  if (!parsed.success) return invalid(parsed.error);
  const a = parsed.data;
  if (!(await deps.allowWrite())) return result(RATE_LIMITED, true);
  const listed = await deps.listGmailAccounts();
  if (!listed.configured) return result({ needs_approval: false, error: "Connected apps are not available right now. Draft the email in the conversation for the artist to send themselves." }, true);
  if (listed.error) return result({ needs_approval: false, error: listed.error }, true);
  if (listed.accounts.length === 0) {
    return result({ needs_approval: false, error: "Gmail is not connected.", connect_url: `${SITE}/app/connections`, note: "Ask the artist to connect Gmail in Artispreneur, or give them the draft to send themselves." }, true);
  }
  const selected = a.connected_account_id ? listed.accounts.find((x) => x.id === a.connected_account_id) : listed.accounts.length === 1 ? listed.accounts[0] : undefined;
  if (!selected) return result({ needs_approval: false, error: "Choose which connected Gmail account to use.", accounts: listed.accounts.map((x) => ({ id: x.id, alias: x.alias })) }, true);
  const contactId = a.contact_id && (await deps.contactOwned(a.contact_id)) ? a.contact_id : null;
  const toolSlug = DRAFT_ACTIONS[a.kind ?? "send_email"];
  const actionArgs = { recipient_email: a.to, subject: a.subject, body: a.body };
  const queued = await deps.createPendingAction({ toolSlug, toolkitSlug: "gmail", summary: a.summary, args: actionArgs, connectedAccountId: selected.id, contactId });
  if (!queued.ok) return result({ needs_approval: false, error: queued.error }, true);
  return result({
    needs_approval: true,
    action_id: queued.id,
    status: "pending",
    action: toolSlug,
    summary: a.summary,
    preview: { to: a.to, subject: a.subject, body: a.body, account: selected.alias ?? selected.id },
    linked_contact: contactId !== null,
    review_url: `${SITE}/app/connections`,
    note: "Queued for the artist's approval. Nothing has been sent. Tell them to review and approve it in Artispreneur; do not queue it again.",
  });
}
