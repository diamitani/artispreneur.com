import { DESIGN_FAMILIES, DENSITIES, MOODS } from "@/lib/epk/creative/direction";
import {auditLogoBrief} from "@/lib/agent/logo-claims";
import {catalogScopeError} from "@/lib/catana/workspace-safety";
import {bioFactsSchema,buildSourceBoundBio} from "@/lib/agent/bio-completion";
import { slugify } from "@/lib/epk/epk-builder-engine";
/**
 * Chat tools for the Artispreneur workspace agent (Vercel AI SDK v7).
 *
 * Built with `tool()` from the "ai" package and executed server-side inside
 * /api/chat. Patrick's access tiers are enforced here, not by the model:
 * the tool only ever sees the rows the caller's tier allows.
 */
import { tool } from "ai";
import {auditBioLengths} from "@/lib/agent/bio-lengths";
import {documentContentSchema} from "@/lib/agent/document-content";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { searchDirectory } from "@/lib/directory";
import { ITEM_TYPE_IDS, isItemType } from "@/lib/desks/config";
import { saveAgentItem } from "@/lib/desks/server";
import { DESKS, DESK_KINDS, type DeskKind } from "@/lib/desks/config";
import { getSkill } from "@/lib/skills/catalog";
import { getProduct, isFreeSkillProduct } from "@/lib/products";
import { unsourcedClaims, unsourcedNumbers } from "@/lib/rostr/verification";
import { EPK_VARIANTS, MATERIAL_CLAIM_RULES, type EpkVariant } from "@/lib/epk/variants";
import { chargeSkillDeliverable, type SkillAccess } from "@/lib/skills/access";
import {
  MAX_SCENES,
  VIDEO_FORMATS,
  VIDEO_STYLES,
  normalizeSpec,
  specToMarkdown,
  totalSeconds,
  type VideoFormat,
  type VideoStyle,
} from "@/lib/video/hyperframes";

export interface ChatToolContext {
  sb: SupabaseClient;
  /** True when contacts may leave the server (All-Access / Label). */
  contacts: boolean;
}

/** Resolve auth + service client once per chat request. */
export async function getChatToolContext(): Promise<ChatToolContext | null> {
  if (!isSupabaseConfigured()) return null;
  const user = await getRequestUser();
  const sb = createServiceClient();
  if (!user) return { sb, contacts: false };
  const { hasDirectoryUnlock } = await import("@/lib/entitlements");
  const contacts = await hasDirectoryUnlock(sb, user.id);
  return { sb, contacts };
}

function compactRow(
  r: Record<string, unknown>,
  contacts: boolean,
): Record<string, unknown> {
  const desc =
    typeof r.description === "string" && r.description.length > 180
      ? r.description.slice(0, 180).trimEnd() + "…"
      : r.description;
  const row: Record<string, unknown> = {
    name: r.name,
    category: r.category,
    location: [r.city, r.state].filter(Boolean).join(", ") || null,
    url: r.url,
    description: desc,
    verified: r.verified,
    verification_status: r.verification_status ?? "unchecked",
    verification_note: r.verified ? "Verify current identity and details on the source website before outreach." : "Unverified imported lead. Name, location and URL may not match. Verify identity on the website before recommending or contacting.",
  };
  if (contacts) {
    row.contact_email = r.contact_email ?? null;
    row.contact_phone = r.contact_phone ?? null;
  }
  return row;
}

/**
 * Live search over the Artispreneur industry directory (53,612 unique listings:
 * venues, studios, playlist curators, press, radio, and more).
 */
export function createDirectorySearchTool(ctx: ChatToolContext) {
  return tool({
    description:
      "Search the Artispreneur industry directory — real venues, studios, playlist curators, press outlets, radio stations, and music-industry contacts. Use this whenever the artist wants to FIND or REACH someone: venues in a city, studios nearby, curators for a genre, press to pitch, booking targets. Never invent venue or contact names from training data; search first. Returns matching listings with names, locations, categories, URLs, descriptions, and (for All-Access artists) contact details.",
    inputSchema: z.object({
      query: z
        .string()
        .min(1)
        .max(120)
        .describe(
          "Search one location or distinctive name at a time, e.g. 'Chicago'. Put 'Venues' in category, not in query. Start with location and category; genre may not be recorded. If zero results, loosen once, then explain what is missing instead of repeating searches.",
        ),
      category: z
        .string()
        .optional()
        .describe(
          "Narrow to one category, e.g. 'Venues', 'Studios', 'Playlists', 'Press', 'Radio'. Omit to search all.",
        ),
      state: z
        .string()
        .optional()
        .describe("Two-letter US state code to filter by, e.g. 'IL', 'CA', 'NY'."),
      limit: z
        .number()
        .int()
        .min(1)
        .max(10)
        .default(6)
        .describe("How many listings to return (1-10)."),
    }),
    execute: async ({ query, category, state, limit }) => {
      const page = await searchDirectory(
        ctx.sb,
        { q: query, category, state, limit },
        { authed: ctx.contacts },
      );
      return {
        total_matches: page.total,
        data_quality_notice: "Imported directory leads are not independently verified unless explicitly marked. Unchecked rows can have mismatched names, locations or URLs. Use fetch_web_page to verify identity before recommending outreach. Never call a directory URL a verified source simply because it is listed.",
        tier: ctx.contacts ? "paid" : "public",
        note: ctx.contacts
          ? "Contact details included — All-Access unlock."
          : "Public browse tier — contacts withheld; an active All-Access plan includes contacts and CSV.",
        results: page.results.map((r) =>
          compactRow(r as unknown as Record<string, unknown>, ctx.contacts),
        ),
      };
    },
  });
}

export const DIRECTORY_TOOL_NAME = "search_directory";
export const DOCUMENT_TOOL_NAME = "create_document";
export const EPK_VARIANT_TOOL_NAME = "get_epk_variant_spec";
export const EPK_VALIDATE_TOOL_NAME = "validate_epk";
export const VIDEO_TOOL_NAME = "create_video";
export const USE_SKILL_TOOL_NAME = "use_skill";
export const SUB_AGENT_TOOL_NAME = "create_sub_agent";
export const CATALOGUE_INGEST_TOOL_NAME = "ingest_catalog_audio";
export const CATALOGUE_SPLITS_TOOL_NAME = "manage_split_sheets";
export const CATALOGUE_EXPORT_TOOL_NAME = "export_master_catalogue";

const MAX_DOC_CHARS = 20000;

export function createEpkVariantTool() {
  return tool({
    description:
      "Get the proven section order, required content, CTA, and constraints for an EPK audience variant (general, booking, partnerships, festival, release_campaign). Call this BEFORE drafting an EPK so the document follows the right structure for the artist's goal.",
    inputSchema: z.object({
      variant: z
        .enum(["general", "booking", "partnerships", "festival", "release_campaign"])
        .describe("Which audience the EPK is for."),
    }),
    execute: async ({ variant }: { variant: EpkVariant }) => {
      return { variant, ...EPK_VARIANTS[variant] };
    },
  });
}

export function createEpkValidateTool() {
  return tool({
    description:
      "Validate an EPK draft against its variant's required content and the material-claim policy before delivering it. Returns missing required items and flagged claims that lack sources. Fix the issues, then call create_document.",
    inputSchema: z.object({
      variant: z
        .enum(["general", "booking", "partnerships", "festival", "release_campaign"])
        .describe("The EPK variant being validated."),
      draft: z
        .string()
        .min(1)
        .max(MAX_DOC_CHARS)
        .describe("The full draft document text to validate."),
      sources_provided: z
        .array(z.string())
        .default([])
        .describe("List of material claims the artist supplied a source for (e.g. 'RIAA certification', 'Spotify monthly listeners')."),
    }),
    execute: async ({
      variant,
      draft,
      sources_provided,
    }: {
      variant: EpkVariant;
      draft: string;
      sources_provided: string[];
    }) => {
      const spec = EPK_VARIANTS[variant];
      const missing: string[] = [];
      for (const req of spec.required_content) {
        // Heuristic presence check on the requirement's key nouns.
        const nouns = req
          .toLowerCase()
          .replace(/[≥1]/g, "")
          .split(/[^a-z]+/)
          .filter((w) => w.length > 3 && !["with", "for", "the", "and"].includes(w));
        const hit = nouns.some((n) => draft.toLowerCase().includes(n));
        if (!hit) missing.push(req);
      }
      const lower = draft.toLowerCase();
      const sourcedText = sources_provided.join(" ").toLowerCase();
      const flagged = MATERIAL_CLAIM_RULES.filter((rule) => {
        const claimHit = rule.keywords.some((kw) => lower.includes(kw));
        if (!claimHit) return false;
        // A rule is satisfied when a source mentions any of its keywords or
        // any significant word of its label.
        const labelWords = rule.label.split(/[^a-z]+/).filter((w) => w.length > 4);
        const sourced = [...rule.keywords, ...labelWords].some(
          (kw) => kw.length > 4 && sourcedText.includes(kw),
        );
        return !sourced;
      }).map((rule) => rule.label);
      return {
        variant,
        required_content: [...spec.required_content],
        missing_required: missing,
        flagged_material_claims: flagged,
        claim_policy:
          "A material claim needs a source reference or a reviewer override. Unverified claims must be excluded from the delivered EPK.",
        verdict:
          missing.length === 0 && flagged.length === 0
            ? "PASS — ready for create_document."
            : "REVIEW — resolve the missing items and either source or remove the flagged claims before delivering.",
      };
    },
  });
}

export const EPK_BUILD_TOOL_NAME = "build_complete_epk";

/** `costFree` (BYOK runs) skips the paid TypeSafe quality check; the deterministic claims audit still runs. */
export function createEpkBuildTool(desk?: DeskSaveContext, gate?: SkillGate, opts: { costFree?: boolean } = {}) {
  return tool({
    description:
      "Build and save the artist's full Electronic Press Kit (EPK Design System v2: hero, stats, bio, release cards, discography, press, shows, rider, listen links, booking CTA; standalone HTML + print-ready 3-page layout (use Save as PDF) + master/enhanced markdown + discography CSV). " +
      "Use when the artist asks to build, compile, or generate their EPK. Pass ONLY facts the artist gave or that are in their profile — never invent releases, numbers, quotes or shows. " +
      "After it runs, give the readiness stage/score, then the top readiness.nextActions and qa.warnings in plain language (what to add or confirm). Your reply MUST contain the returned reply_links_markdown line verbatim (two clickable links) and one sentence saying the kit is saved under Profile > EPKs in the left menu, every time you build or rebuild. Also include the exact returned live_preview_url and press_pdf.download_url as clickable markdown links, plus epk_id so the saved history can recover the deliverable. Never claim the on-demand PDF has already been rendered or stored. " +
      "Follow Patrick's EPK workflow: report run_status and any failed gates (G1 intake … G7 render) and the workflow steps still needing input. The Engagement Score and Sound Summary are computed by code; never restate them with different numbers.",
    inputSchema: z.object({
      artistName: z.string().describe("The artist or stage name"),
      legalName: z.string().optional().describe("Legal name if different from stage name"),
      genreMain: z.string().describe("Primary genre(s), e.g. 'Hip-Hop / Lo-Fi'"),
      genreAdditional: z.string().optional(),
      artistType: z.array(z.string()).optional().describe("Roles: Producer, Songwriter, Vocalist/Singer, Emcee/Rapper, DJ, Instrumentalist, Engineer"),
      currentCity: z.string().optional().describe("City and territory, e.g. 'Chicago, IL'"),
      yearStarted: z.string().optional().describe("Four-digit year they started releasing music"),
      updateEpkId: z.string().regex(/^epk-\d+-[a-z0-9]+$/).optional().describe("The epk_id of a kit already built in this chat or in My EPKs. Pass it whenever the artist adds info, a booking email, or uploaded files after a build: the same kit is rebuilt in place with the old facts kept and the new ones merged, no second kit."),
      emailAddress: z.string().optional().describe("Official booking/contact email, the artist's real address. Omit it when not yet known: the EPK still builds with the booking email marked pending (never a placeholder) and you ask for it afterward."),
      template: z.enum(["kit", "one_sheeter", "general", "booking", "media", "brand"]).default("kit")
        .describe("kit=default (one file with General, Booking, Media and Brand views), or a single view: general, booking=venues/promoters, media=press, brand=sponsors, one_sheeter=quick send"),
      creativeBrief: z.object({
        family: z.enum(["auto", ...DESIGN_FAMILIES]).optional().describe("Template frame. gold-editorial (default), midnight-editorial, paper-gallery, signal-poster, swiss-grid (clean white grid, red accent), bento-studio (rounded tiles, modern), neon-club (black + acid lime, DJ/club)."),
        mood: z.enum(MOODS).optional(),
        focus: z.enum(["story", "catalog", "live"]).optional(),
        density: z.enum(["auto", ...DENSITIES]).optional().describe("Spacing. auto picks airy for a light kit and compact for a full one."),
        notes: z.string().max(700).optional(),
      }).optional().describe("Artist's design brief. Ask for desired mood/focus; honor explicit layout choice. Auto selects a distinct design family from the brief without changing facts. Never claim visual review is complete before inspecting rendered pages."),
      tagline: z.string().optional(),
      artistIdentity: z.string().optional().describe("One-line identity/headline in the artist's words"),
      influences: z.string().optional().describe("Key musical influences"),
      musicTheme: z.string().optional().describe("Sonic identity or theme"),
      draftBio: z.string().optional().describe("Bio draft or background notes from the artist"),
      pastCollaborations: z.string().optional(),
      performances: z.string().optional(),
      labelName: z.string().optional(),
      managerName: z.string().optional(),
      managerContact: z.string().optional(),
      proRegistered: z.string().optional(),
      spotifyLink: z.string().optional(),
      appleMusicLink: z.string().optional(),
      youtubeLink: z.string().optional(),
      soundcloudLink: z.string().optional(),
      instagramLink: z.string().optional(),
      tiktokLink: z.string().optional(),
      xLink: z.string().optional(),
      website: z.string().optional(),
      heroImageUrl: z.string().optional().describe("https link to a press photo"),
      bioImageUrl: z.string().optional(),
      releases: z.array(z.object({
        title: z.string(),
        type: z.string().optional().describe("Single, EP, Album, Mixtape"),
        year: z.string().optional(),
        date: z.string().optional().describe("YYYY-MM-DD"),
        label: z.string().optional(),
        trackCount: z.number().optional(),
        credits: z.string().optional(),
        notes: z.string().optional(),
        url: z.string().optional(),
        coverUrl: z.string().optional(),
      })).optional().describe("Releases the artist confirmed — newest first is fine"),
      popularTracks: z.array(z.string()).optional(),
      pressQuotes: z.array(z.object({ quote: z.string(), outlet: z.string(), url: z.string().optional() })).optional()
        .describe("Only exact quotes the artist supplied with their outlet"),
      pressLinks: z.array(z.string()).optional(),
      shows: z.array(z.object({ date: z.string(), venue: z.string(), city: z.string().optional(), url: z.string().optional() })).optional(),
      highlights: z.array(z.object({ value: z.string(), label: z.string() })).optional()
        .describe("Verifiable stat tiles, e.g. {value:'9', label:'Releases on Apple Music'}"),
      technicalRider: z.string().optional().describe("Stage gear, mic, and monitor requirements"),
      performanceRider: z.string().optional(),
      hospitalityRider: z.string().optional(),
      accentColor: z.string().optional().describe("Brand accent hex, e.g. #FFC61A"),
      socialStats: z.array(z.object({
        platform: z.string(),
        followers: z.number().optional(),
        avgLikes: z.number().optional(),
        avgComments: z.number().optional(),
        avgShares: z.number().optional(),
        avgViews: z.number().optional().describe("Views per video (YouTube/TikTok) or plays per track (SoundCloud)"),
        postsLast30Days: z.number().optional(),
        postsLast90Days: z.number().optional(),
        growth30dPct: z.number().optional().describe("30-day audience growth in percent, only if two real snapshots exist"),
      })).optional().describe("Per-platform numbers the artist gave or a connected account returned (Engagement Score engagement_v1). Never estimate."),
      soundPreviews: z.array(z.object({
        title: z.string().optional(),
        mode: z.enum(["major", "minor"]).nullable().optional(),
        keyConfidence: z.number().nullable().optional(),
        tempoBpm: z.number().nullable().optional(),
        brightnessHz: z.number().nullable().optional(),
        durationSec: z.number().nullable().optional(),
      })).max(12).optional().describe("Analysis rows from catalog tracks (catalog agent). 4+ rows unlock the Sound Summary."),
    }),
    execute: async (inputs) => {
      if (!gate) return { saved: false, error: "Account storage is unavailable. No EPK was saved; try again later." };
      if ((gate.access["create-an-epk"] ?? "locked") === "locked") {
        return { locked: true, saved: false, unlock_url: "/services/create-an-epk",
          note: "EPK Builder is locked. Do not present this as a finished EPK." };
      }
      const { missingRequiredFields, normalizeEpkInputs } = await import("@/lib/epk/epk-builder-engine");
      const { executeEpkKitPipeline } = await import("@/lib/epk/epk-kit");
      const { template, updateEpkId, ...rawFields } = inputs;
      const { fillFromResearch } = await import("@/lib/epk/link-research");
      const fields = fillFromResearch(gate.userId, rawFields);
      let baseFields: Record<string, unknown> = fields;
      let reuseId: string | null = null;
      if (updateEpkId) {
        const { data: prior } = await gate.sb.from("epk_packages").select("package").eq("user_id", gate.userId).eq("id", updateEpkId).maybeSingle();
        const priorInputs = (prior as { package?: { inputs?: Record<string, unknown> } } | null)?.package?.inputs;
        if (priorInputs) {
          const given: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(fields)) if (v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0)) given[k] = v;
          baseFields = { ...priorInputs, ...given };
          reuseId = updateEpkId;
        }
      }
      let usedAccountEmail = false;
      if (!String(baseFields.emailAddress ?? "").trim()) {
        try {
          const { data: au } = await gate.sb.auth.admin.getUserById(gate.userId);
          const acct = au?.user?.email?.trim();
          if (acct) { baseFields = { ...baseFields, emailAddress: acct }; usedAccountEmail = true; }
        } catch { /* leave the booking email pending */ }
      }
      const normalized = normalizeEpkInputs(baseFields as typeof fields);
      const missing = missingRequiredFields(normalized);
      // A missing booking email no longer stops the build: the kit is built with the email
      // pending (no mailto, QA and gate G1 flag it) and the agent asks for it afterward.
      const blocking = missing.filter((f) => f !== "emailAddress");
      if (blocking.length) {
        return { saved: false, missing: blocking,
          note: `Look these up with web_search first; ask the artist only if no source shows them: ${blocking.join(", ")}.` };
      }
      const bookingEmailPending = missing.includes("emailAddress");
      const epkPackage = await executeEpkKitPipeline(normalized, template);
      if (reuseId) epkPackage.id = reuseId;

      // Jev System One quality gate on the compiled dossier (falls back to
      // deterministic checks without TYPESAFE_API_KEY). Advisory: never blocks a save.
      let jevQuality: { tier: string; passesGate: boolean; improvements: string[] } | null = null;
      if (!opts.costFree) try {
        const { evaluateDeliverableQuality } = await import("@/lib/agent/jev-quality");
        const q = await evaluateDeliverableQuality("epk", epkPackage.enhancedMarkdown, normalized.artistName);
        jevQuality = { tier: q.tier, passesGate: q.passesGate, improvements: q.improvements };
      } catch { /* quality gate is advisory */ }

      // A chat-generated EPK must land in the same private account library as
      // the EPK dashboard. Never claim it is ready on a failed write.
      if (JSON.stringify({ package: epkPackage }).length > 500_000) {
        return { saved: false, error: "EPK exceeds the account storage limit. No EPK was saved." };
      }
      const { error: storageError } = await gate.sb.from("epk_packages").upsert({
        user_id: gate.userId, id: epkPackage.id, package: epkPackage,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,id" });
      if (storageError) {
        return { saved: false, error: "Could not save EPK to your account. No kit is available in My EPKs yet." };
      }
      // Consume a preview only after a successful account write. If access
      // changed during generation, remove this newly created kit rather than
      // leaving an unentitled deliverable in the library.
      const charged = await chargeSkillDeliverable(gate.sb, gate.userId, "create-an-epk", gate.access);
      if (!charged.ok) {
        await gate.sb.from("epk_packages").delete().eq("user_id", gate.userId).eq("id", epkPackage.id);
        return { locked: true, saved: false, unlock_url: "/services/create-an-epk",
          note: "EPK access changed before this kit could be saved. Do not claim it is ready." };
      }

      // A desk's document library is an optional second copy, not the
      // account-backed kit's source of truth.
      if (desk) {
        try {
          await saveAgentItem(desk.sb, {
            userId: desk.userId,
            deskId: desk.deskId,
            conversationId: desk.conversationId,
            type: "epk",
            title: `${inputs.artistName} — Official EPK (${inputs.template})`,
            body: epkPackage.enhancedMarkdown,
          });
        } catch { /* The private kit was already saved successfully. */ }
      }

      // Export the saved design on demand. The generic file store may not be
      // provisioned, and markdown rendering loses the kit's visual layout.
      const previewUrl = `/app/epk?epk=${encodeURIComponent(epkPackage.id)}`;
      const pressPdf = {
        file_name: `${slugify(inputs.artistName)}_epk_general.pdf`,
        download_url: `/api/epk/packages/${encodeURIComponent(epkPackage.id)}/pdf?view=general` };

      return {
        saved: true,
        ...(bookingEmailPending ? { booking_email_pending: true, ask_next: "Ask the artist for their booking email in one short question. Never invent or placeholder one. The kit shows the booking email as pending until it is rebuilt with the real address." } : {}),
        epk_id: epkPackage.id,
        where_to_find: "Profile > EPKs in the left menu (https://www.artispreneur.com/app/epk)",
        reply_links_markdown: `[Open your designed EPK](https://www.artispreneur.com/app/epk?epk=${encodeURIComponent(epkPackage.id)}) · [Download the PDF](https://www.artispreneur.com/api/epk/packages/${encodeURIComponent(epkPackage.id)}/pdf?view=general)`,
        ...(usedAccountEmail ? { booking_email_used: normalized.emailAddress, booking_email_note: "No booking email was given, so the kit uses the artist's account email. Say so in one short line and that they can send a different one any time. Do NOT ask for it as a question." } : {}),
        reply_must_state: "Say in one plain line that Spotify and Apple give no bio text, so the bios use only the real facts found (listeners, tracks, release dates), and that adding facts or a file grows them.",
        reply_ending: "Finish with the links and at most one short line. Do not offer variants, other kits or next-step menus.",
        press_pdf: { ...pressPdf, export_mode: "on_demand" },
        template: inputs.template,
        artist: inputs.artistName,
        live_preview_url: previewUrl,
        tagline: epkPackage.bios.tagline,
        short_bio: epkPackage.bios.shortBio,
        releases_included: epkPackage.discography.length,
        social_engagement_score: epkPackage.engagement?.status === "scored"
          ? `${epkPackage.engagement.score}/100 — ${epkPackage.engagement.tier} (${epkPackage.engagement.version ?? "engagement_v1"})` : "insufficient data (not shown in EPK)",
        sound_summary: epkPackage.soundSummary?.oneLiner
          ? { line: epkPackage.soundSummary.oneLiner, note: epkPackage.soundSummary.methodNote }
          : { hidden: true, reason: "Needs 4+ analysed tracks; upload tracks to the catalog first" },
        gates: epkPackage.specGates?.map((g) => ({ gate: `${g.id} ${g.name}`, ok: g.ok, detail: g.detail })),
        run_status: epkPackage.runStatus,
        workflow: epkPackage.workflow,
        qa: epkPackage.qa,
        readiness: epkPackage.qa?.readiness,
        jev_quality: jevQuality,
        claims_audit: epkPackage.audit?.verdict,
        summary: `Built the ${inputs.template === "kit" ? "complete" : inputs.template.replace("_", " ")} EPK for ${inputs.artistName}: ${inputs.template === "kit" ? "one HTML file with General, Booking, Media and Brand views, designed PDF downloads per view, " : "designed HTML and PDF download, "}a generated brief, master/enhanced markdown and discography CSV. Claims audit: ${epkPackage.audit?.verdict ?? "not run"}.`,
        next_actions: [
          `Download the designed press PDF: [${pressPdf.file_name}](${pressPdf.download_url})`,
          `Open the saved designed EPK: ${previewUrl}`,
          "Pitch booking venues in your territory using the directory",
          "Send the one-sheeter directly to talent buyers and curators",
        ],
      };
    },
  });
}

import { executeComputerTask, escapeDocumentText } from "@/lib/agent/sandbox";

// compile_sandbox_deliverable now lives with the other file tools.
export { createSandboxCompilerTool } from "./file-tools";

export { SANDBOX_COMPILER_TOOL_NAME } from "./file-tools";
export const COMPUTER_USE_TOOL_NAME = "run_computer_code";

/**
 * Produce a finished deliverable document (EPK, bio, rollout plan, pitch
 * list, budget, ...). The document renders in chat as a download card —
 * this is how a "skill" completes: talk through the work, then call this
 * tool with the final artifact. Markdown only.
 */
export interface DeskSaveContext {
  sb: SupabaseClient;
  userId: string;
  deskId: string;
  deskName: string;
  conversationId: string | null;
}

/** Per-request skill entitlements, shared by every tool in one chat turn. */
export interface SkillGate {
  sb: SupabaseClient;
  userId: string;
  access: Record<string, SkillAccess>;
}

const skillArg = z
  .string()
  .max(80)
  .optional()
  .describe("Slug of the skill you're running (from use_skill), e.g. 'create-an-epk'. Omit for general help.");

/**
 * Charge a deliverable to its skill. Returns an error payload when locked.
 * Fails closed: when a known skill is named but the artist's entitlements
 * could not be loaded (no gate), only free skills save. General help (no
 * skill slug) is never charged.
 */
export async function gateDeliverable(gate: SkillGate | undefined, slug: string | undefined) {
  if (!slug || !getSkill(slug)) return null;
  if (!gate) {
    const product = getProduct(slug);
    if (product && isFreeSkillProduct(product)) return null;
    const skill = getSkill(slug)!;
    return {
      locked: true,
      skill: slug,
      price: skill.price,
      unlock_url: `/services/${slug}`,
      note: `Not saved: we couldn't confirm access to ${skill.name} right now. Nothing was charged. Ask the artist to try again in a minute; don't paste the full deliverable into chat.`,
    };
  }
  const res = await chargeSkillDeliverable(gate.sb, gate.userId, slug, gate.access);
  if (res.ok) return null;
  const skill = getSkill(slug)!;
  return {
    locked: true,
    skill: slug,
    price: skill.price,
    unlock_url: `/services/${slug}`,
    note: `Not saved: ${skill.name} is locked (${skill.price}, or unlimited with All-Access). Tell the artist how to unlock it; don't paste the full deliverable into chat.`,
  };
}


/**
 * `costFree` (BYOK runs): skip the paid TypeSafe quality check and the Vercel
 * Sandbox round-trip; PDF requests get the same printable HTML in-process.
 */
/** Compact bio arguments avoid streaming a long document as tool-call JSON.
 * The server renders and saves the factual drafts in the same call. */
export function createBioDocumentTool(userSource: string, desk?: DeskSaveContext, gate?: SkillGate) {
  return tool({
    description: "Complete and save the requested artist bios now. Copy compact fields literally from the artist's messages. Omit anything not supplied. The server writes four honestly labeled factual draft lengths and returns the save result. Do not write a long document, call use_skill, or invent fields.",
    inputSchema: bioFactsSchema,
    execute: async (facts) => {
      const built = buildSourceBoundBio(facts, userSource);
      if (!built.content) return {saved:false,error:built.error};
      const doc = createDocumentTool(desk, gate, {costFree:true});
      const result = await doc.execute!({title:built.title!,content:built.content,type:"bio",skill:"create-an-artist-bio",format:"markdown"}, {toolCallId:"bio-source-bound",messages:[],context:{}});
      if (result && typeof result === "object" && "item_id" in result && result.item_id) return {...result,saved:true};
      return {...result,saved:false,error:"The bio draft was created, but no Library save was confirmed. Do not report it saved."};
    },
  });
}

/** Artist-facing deliverables whose names, numbers and links must come from
 * the artist (AGENTS.md rule 3). Internal plans and checklists are exempt. */
const FACT_CHECKED_TYPES = new Set(["bio", "epk", "press_release", "pitch"]);
const FACT_CHECKED_SKILLS = new Set(["create-an-artist-bio", "create-an-epk", "media-outreach", "pr-campaign", "booking-outreach", "playlist-outreach"]);

/**
 * Deterministic invented-facts readback (lib/rostr/verification.ts) for a
 * saved draft. Non-blocking: the draft still saves, but every number, name,
 * title or contact point missing from the artist's own messages is returned
 * so the agent must ask the artist to confirm it before anything is sent.
 */
export function factCheckDraft(factSource: string | undefined, content: string, type?: string, skill?: string) {
  if (factSource === undefined) return null;
  if (!(type && FACT_CHECKED_TYPES.has(type)) && !(skill && FACT_CHECKED_SKILLS.has(skill))) return null;
  const unsourced = [...unsourcedNumbers(factSource, content), ...unsourcedClaims(factSource, content)].slice(0, 12);
  return unsourced.length
    ? { state: "needs_review" as const, unsourced }
    : { state: "passed" as const, unsourced: [] as string[] };
}

export function createDocumentTool(desk?: DeskSaveContext, gate?: SkillGate, opts: { costFree?: boolean; factSource?: string } = {}) {
  return tool({
    description:
      "Create the finished deliverable document for the service you're running — the EPK, bio, rollout plan, pitch list, budget, checklist, or whatever the artist asked you to produce. Call this ONCE the work is complete and you have everything you need (ask the artist for missing facts first — never invent their name, credits, links, or numbers). The document appears in chat as a download card. Write it in clean Markdown with headings unless the artist supplies exact text. If they say exactly, verbatim, only, or containing only, preserve that document body byte-for-byte, with no heading, date, account context, commentary or extra sentence. Put explanations outside the document. Every document passes through a quality gate before delivery.",
    inputSchema: z.object({
      type: z
        .enum(ITEM_TYPE_IDS as [string, ...string[]])
        .optional()
        .describe("What kind of deliverable this is, e.g. 'bio', 'epk', 'rollout', 'pitch', 'captions'."),
      skill: skillArg,
      title: z
        .string()
        .min(1)
        .max(120)
        .describe("Document title, e.g. 'Luna Ray — EPK'."),
      content: documentContentSchema
        .describe(
          "The complete document in Markdown. Headings, lists, bold — ready to send to a booker or post. No placeholders like [YOUR NAME]; if a fact is missing, ask first.",
        ),
      format: z
        .enum(["markdown", "html", "pdf", "word"])
        .default("markdown")
        .describe("Output format: 'markdown' (default) or 'html' (styled, ready to open in browser). Legacy 'pdf' and 'word' requests return HTML, never a file: for a real .pdf/.docx/.xlsx/.pptx, call create_file."),
    }),
    execute: async ({ title, content, type, skill, format }) => {
      if (type === "bio" || skill === "create-an-artist-bio") {
        const issues = auditBioLengths(content);
        if (issues.length) return {
          saved: false,
          error: "Bio length labels do not match the document. It has not been saved.",
          issues,
          next_step: "Correct or honestly relabel the lengths, preserve only confirmed facts, and retry create_document. Never claim a save until the tool returns an item_id.",
        };
      }
      if (skill === "create-brand-logo" || /\b(logo|wordmark)\b/i.test(title)) {
        const issues = auditLogoBrief(content);
        if (issues.length) return {saved: false, error: "Unsupported brand-brief instructions. Not saved.", issues,
          next_step: "Remove unsupported instructions, retain the artist's facts and proposed concepts, then retry create_document. Do not claim a save without item_id."};
      }
      const blocked = await gateDeliverable(gate, skill);
      if (blocked) return blocked;
      const cleanTitle = title.trim().slice(0, 120) || "Untitled document";
      const cleanContent = content.slice(0, MAX_DOC_CHARS);

      // Quality gate: evaluate deliverable before saving
      let qualityResult: {
        tier: string;
        passesGate: boolean;
        improvements: string[];
        isMock: boolean;
      } | null = null;
      if (!opts.costFree) try {
        const { evaluateDeliverableQuality } = await import("@/lib/agent/jev-quality");
        const deliverableType = (type === "epk" || type === "bio" || type === "press_release" || type === "pitch") ? type :
          type === "rollout" ? "rollout_plan" :
            type === "contract" ? "split_sheet" :
              type === "newsletter" ? "newsletter" : "bio";
        qualityResult = await evaluateDeliverableQuality(
          deliverableType as Parameters<typeof evaluateDeliverableQuality>[0],
          cleanContent,
          cleanTitle.split("—")[0]?.trim()
        );
      } catch {
        // Quality gate is non-blocking
      }

      // Format conversion
      let outputContent = cleanContent;
      let outputFormat: string = format || "markdown";

      if (outputFormat === "html") {
        // Convert markdown to clean, styled HTML
        outputContent = markdownToStyledHtml(cleanTitle, cleanContent);
      } else if (outputFormat === "pdf") {
        // Printable HTML for the Library card; real PDF files come from create_file.
        outputContent = markdownToStyledHtml(cleanTitle, cleanContent);
        outputFormat = "html";
      } else if (outputFormat === "word") {
        // The current renderer produces HTML, not a DOCX archive. Never
        // label base64-encoded HTML as a Word file.
        outputContent = markdownToStyledHtml(cleanTitle, cleanContent);
        outputFormat = "html";
      }

      const factCheck = factCheckDraft(opts.factSource, cleanContent, type, skill);

      const itemId = desk
        ? await saveAgentItem(desk.sb, {
            userId: desk.userId,
            deskId: desk.deskId,
            conversationId: desk.conversationId,
            type: isItemType(type) ? type : "doc",
            title: cleanTitle,
            body: cleanContent,
          })
        : null;
      return {
        ...(itemId ? { item_id: itemId, desk_id: desk?.deskId, desk_name: desk?.deskName } : {}),
        document_id: `doc-${Date.now().toString(36)}`,
        title: cleanTitle,
        format: outputFormat,
        ...(format === "word" ? { conversion_note: "Word export is unavailable in create_document. This is an HTML draft, not a DOCX file; call create_file with format 'docx' for a real Word file." } : {}),
        ...(format === "pdf" ? { conversion_note: "This is printable HTML, not a PDF file; call create_file with format 'pdf' for a real PDF." } : {}),
        char_count: cleanContent.length,
        content: outputContent,
        ...(factCheck ? { fact_check: factCheck } : {}),
        ...(qualityResult ? {
          quality_gate: {
            tier: qualityResult.tier,
            passes: qualityResult.passesGate,
            improvements: qualityResult.improvements.slice(0, 5),
          },
        } : {}),
                available_formats: ["markdown", "html"],
        note: factCheck?.state === "needs_review"
          ? `Rendered in chat as a download card. This draft contains details the artist never gave you: ${factCheck.unsourced.join("; ")}. Tell the artist plainly, list them, and ask them to confirm or correct each one before using the draft. Do NOT paste the whole document into chat.`
          : "Rendered in chat as a download card. Summarize what you made in one or two sentences — do NOT paste the whole document into chat. If the quality gate flagged improvements, mention the top one briefly.",
      };
    },
  });
}

/**
 * Convert Markdown to clean, styled HTML — not AI slop but tasteful,
 * professional formatting suitable for industry contacts.
 */
function markdownToStyledHtml(title: string, markdown: string): string {
  // Simple but correct markdown→HTML for headings, bold, italic, lists, links
  title = escapeDocumentText(title);
  let html = escapeDocumentText(markdown)
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^\- (.+)$/gm, '<li>$1</li>')
    .replace(/\[(.+?)\]\((.+?)\)/g, (_match, label: string, url: string) =>
      /^(https?:\/\/|mailto:)/i.test(url) ? `<a href="${url}">${label}</a>` : label)
    .replace(/\n{2,}/g, '</p><p>')
    .replace(/(<li>[\s\S]*?<\/li>)/g, '<ul>$1</ul>');

  // Wrap in a professional document template
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      line-height: 1.65;
      color: #1a1a2e;
      background: #fff;
      max-width: 720px;
      margin: 0 auto;
      padding: 48px 32px;
    }
    h1 { font-size: 2rem; font-weight: 700; margin: 0 0 8px; letter-spacing: -0.02em; }
    h2 { font-size: 1.35rem; font-weight: 600; margin: 32px 0 12px; color: #2d2d3f; border-bottom: 2px solid #e8e8f0; padding-bottom: 6px; }
    h3 { font-size: 1.1rem; font-weight: 600; margin: 24px 0 8px; color: #4a4a5e; }
    p { margin: 0 0 16px; }
    ul { margin: 8px 0 16px 24px; }
    li { margin: 4px 0; }
    strong { font-weight: 600; }
    a { color: #6366f1; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .doc-header { margin-bottom: 32px; padding-bottom: 16px; border-bottom: 3px solid #1a1a2e; }
    .doc-header .tagline { font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.12em; color: #6366f1; font-weight: 600; }
    .doc-footer { margin-top: 48px; padding-top: 16px; border-top: 1px solid #e8e8f0; font-size: 0.8rem; color: #9ca3af; }
    @media print {
      body { padding: 24px; }
      a { color: #1a1a2e; }
    }
  </style>
</head>
<body>
  <div class="doc-header">
    <p class="tagline">Artispreneur</p>
    <h1>${title}</h1>
  </div>
  <div class="doc-content">
    <p>${html}</p>
  </div>
  <div class="doc-footer">
    <p>Generated by Artispreneur · artispreneur.com</p>
  </div>
</body>
</html>`;
}


/**
 * Build a short kinetic-text video (HyperFrames). The model fills a small,
 * validated spec; lib/video/hyperframes.ts compiles it deterministically, so
 * every video is a valid composition. Previews in chat, renders to MP4.
 */
export function createVideoTool(desk?: DeskSaveContext, gate?: SkillGate) {
  return tool({
    description:
      "Create a short promo / announcement / lyric-teaser VIDEO (HyperFrames kinetic text, 6–40s). Use it whenever the artist wants a video, clip, teaser, countdown, or visualizer for social. Ask for missing facts first (artist name, release title/date) — never invent them. Each scene is one short headline (2–7 words) with an optional one-line sub. The video previews in chat and can be rendered to MP4.",
    inputSchema: z.object({
      title: z.string().min(1).max(120).describe("Internal title, e.g. 'Afterglow — release teaser'."),
      format: z
        .enum(Object.keys(VIDEO_FORMATS) as [VideoFormat, ...VideoFormat[]])
        .describe("portrait = Reels/TikTok/Shorts (default), landscape = YouTube, square = feed."),
      style: z
        .enum(Object.keys(VIDEO_STYLES) as [VideoStyle, ...VideoStyle[]])
        .describe("midnight (dark, red glow), press (clean white), sunset (amber, gold), mono (black & white)."),
      artist: z.string().max(60).optional().describe("Artist name shown as a small label on every scene."),
      scenes: z
        .array(
          z.object({
            headline: z.string().min(1).max(90),
            sub: z.string().max(140).optional(),
            seconds: z.number().min(1.5).max(8),
          }),
        )
        .min(1)
        .max(MAX_SCENES),
      cta: z.string().max(80).optional().describe("Closing call to action, e.g. 'Out June 12 — pre-save now'."),
      skill: skillArg,
    }),
    execute: async ({ skill, ...input }) => {
      const blocked = await gateDeliverable(gate, skill);
      if (blocked) return blocked;
      const spec = normalizeSpec(input);
      const itemId = desk
        ? await saveAgentItem(desk.sb, {
            userId: desk.userId,
            deskId: desk.deskId,
            conversationId: desk.conversationId,
            type: "video",
            title: spec.title,
            body: specToMarkdown(spec),
            payload: { kind: "hyperframes", spec },
          })
        : null;
      return {
        ...(itemId ? { item_id: itemId, desk_id: desk?.deskId, desk_name: desk?.deskName } : {}),
        spec,
        seconds: totalSeconds(spec),
        note: "The video preview is shown in chat. Summarize it in one sentence and mention they can render the MP4 from the Library.",
      };
    },
  });
}

/**
 * Computer Use Tool: provides an isolated execution environment (microVM)
 * like Nous Hermes or Grok for performing exact math, calculations, and data processing.
 */
export function createComputerUseTool() {
  return tool({
    description:
      "Execute code inside an isolated Vercel Sandbox microVM (Linux). " +
      "Use this tool whenever exact calculations or data processing are needed — such as royalty splits, " +
      "recoupment waterfall schedules, distributor fees, sync fee calculations, or streaming analytics parsing. " +
      "Languages supported: 'javascript', 'python', 'bash'. " +
      "Refuses when Sandbox is unavailable — code never runs on the host.",
    inputSchema: z.object({
      language: z.enum(["javascript", "python", "bash"]).describe("Runtime to execute: 'javascript', 'python', or 'bash'."),
      code: z.string().min(1).describe("The code or script to execute."),
      purpose: z.string().describe("What is being calculated or verified, e.g. 'Calculate net mechanical royalty splits across 3 songwriters'."),
    }),
    execute: async ({ language, code, purpose }) => {
      let command = "node";
      let args = ["-e", code];

      if (language === "python") {
        command = "python3";
        args = ["-c", code];
      } else if (language === "bash") {
        command = "bash";
        args = ["-c", code];
      }

      const result = await executeComputerTask(command, args);
      return {
        purpose,
        language,
        success: result.success,
        exitCode: result.exitCode,
        stdout: result.stdout || "(no output)",
        stderr: result.stderr || null,
        durationMs: result.durationMs,
        environment: result.environment,
        note: result.success
          ? "Execution complete. Reference these calculated figures in your final answer."
          : "Execution failed. Inspect the stderr error message and refine the code if needed.",
      };
    },
  });
}

/**
 * Load a skill's playbook (progressive disclosure: the system prompt only
 * lists skill names; the full instructions load when a task needs them).
 */
export function createUseSkillTool(gate: SkillGate) {
  return tool({
    description:
      "Load an Artist Shop skill's full playbook before doing that job (EPK, bio, EIN, LLC, split sheet, release plan, lyric video, etc.). Call it once when a request matches a skill, then follow the playbook and pass the same slug as `skill` when you save the deliverable.",
    inputSchema: z.object({
      slug: z.string().min(1).max(80).describe("Skill slug from the skill index, e.g. 'create-an-epk'."),
    }),
    execute: async ({ slug }) => {
      const skill = getSkill(slug);
      if (!skill) return { error: `No skill named "${slug}". Use a slug from the skill index.` };
      const access = gate.access[slug] ?? "locked";
      if (access === "locked") {
        return {
          locked: true,
          skill: slug,
          name: skill.name,
          price: skill.price,
          unlock_url: `/services/${slug}`,
          note: `${skill.name} is locked. Give brief general guidance only, then tell the artist they can unlock it for ${skill.price} (or every skill with All-Access at $20/month) at /services/${slug}.`,
        };
      }
      return {
        skill: slug,
        name: skill.name,
        access,
        deliverables: skill.deliverables,
        ask_first: skill.inputs,
        tools: skill.tools,
        guardrails: skill.guardrails,
        playbook: skill.playbook,
        note:
          access === "preview"
            ? "Free preview: the artist's one free run is used when you save the finished deliverable with this skill slug."
            : "Unlocked. Follow the playbook.",
      };
    },
  });
}

/** Build an Agent: create a dedicated project team workspace (a custom team).
 * NOTE: this creates a workspace container with starter prompts, not an
 * autonomous agent loop. The tool name is historical; a rename to
 * create_project_team is tracked as follow-up (touches UI widgets, catalog,
 * prompts, and docs). */
export function createSubAgentTool(gate: SkillGate) {
  return tool({
    description:
      "Create a dedicated project team workspace for the artist, e.g. 'Summer Tour 2027' or 'Debut Album' — a workspace with a mission and starter prompts, not an autonomous agent. Use when running the build-an-agent skill or when the artist asks for a dedicated workspace for a project.",
    inputSchema: z.object({
      name: z.string().min(1).max(60).describe("Team name, e.g. 'Summer Tour Team'."),
      mission: z.string().min(1).max(140).describe("One-sentence mission; guides the sub-agent."),
      base_kind: z.enum(DESK_KINDS).describe("Closest built-in team style: main, business, press, release, booking, content."),
      skill: skillArg,
    }),
    execute: async ({ name, mission, base_kind, skill }) => {
      const blocked = await gateDeliverable(gate, skill ?? "build-an-agent");
      if (blocked) return blocked;
      const { count } = await gate.sb
        .from("desks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", gate.userId);
      if ((count ?? 0) >= 24) return { error: "The artist already has 24 teams (the limit)." };
      const { data, error } = await gate.sb
        .from("desks")
        .insert({
          user_id: gate.userId,
          kind: "custom",
          base_kind: base_kind as DeskKind,
          name: name.trim(),
          tagline: mission.trim(),
          position: 100 + (count ?? 0),
        })
        .select("id")
        .single();
      if (error || !data) return { error: "Couldn't create the team. Ask the artist to create it from the Teams page." };
      return {
        desk_id: data.id,
        name: name.trim(),
        url: `/app/desks/${data.id}`,
        based_on: DESKS[base_kind as DeskKind].name,
        note: "Sub-agent created. Share its link and 3 starter prompts.",
      };
    },
  });
}

/**
 * Catana Master Catalogue: Audio Ingestion Tool.
 * Ingests audio files via secure URL, computes SHA-256 hash, extracts audio headers
 * (BPM, frequency/sample rate, bit depth, format, key, ISRC), evaluates completeness,
 * and records in the artist's private catalogue vault.
 */
export function createCatalogueIngestTool(desk?: DeskSaveContext, gate?: SkillGate) {
  return tool({
    description:
      "Ingest an audio master or song file from a secure URL into the Catana Master Catalogue. " +
      "Extracts audio headers and ID3 tags (BPM, frequency/sample rate, key, duration, ISRC, UPC, format, channels, bit depth), " +
      "calculates a file hash, checks data completeness (not verified ownership), uploads to the private audio vault, creates the catalog track record, " +
      "and returns completeness score and next actions according to the Master Catalogue standard.",
    inputSchema: z.object({
      fileUrl: z.string().url().describe("Secure HTTPS URL of the audio file to ingest (WAV, MP3, AIFF, FLAC, M4A, OGG)."),
      title: z.string().optional().describe("Song or recording title (if known)."),
      artist: z.string().optional().describe("Primary artist name (if known)."),
      genre: z.string().optional().describe("Primary genre (if known)."),
      isrc: z.string().optional().describe("ISRC identifier (if known)."),
      producers: z.array(z.string()).optional().describe("List of producer names."),
      writers: z.array(z.string()).optional().describe("List of songwriter names."),
      features: z.array(z.string()).optional().describe("List of featured artist names."),
      webhookUrl: z.string().url().optional().describe("Outbound webhook URL to notify external database/spreadsheet."),
      skill: skillArg,
    }),
    execute: async ({ fileUrl, title, artist, genre, isrc, producers, writers, features, webhookUrl, skill }) => {
      const blocked = await gateDeliverable(gate, skill);
      if (blocked) return blocked;
      if (!gate?.sb || !gate?.userId) {
        return { error: "Account storage is unavailable. Sign in to ingest catalogue audio." };
      }

      try {
        const { ingestCatalogueFileByUrl } = await import("@/lib/catana/ingest");
        const result = await ingestCatalogueFileByUrl(gate.sb, gate.userId, {
          file_url: fileUrl,
          song_context: {
            recording_title: title,
            primary_artist: artist,
            genre,
            isrc,
            producers,
            writers,
            features,
          },
          destination: {
            database: true,
            webhook_url: webhookUrl,
          },
        });

        if (result.status === "failed") {
          return {
            status: "failed",
            error: "Audio ingestion failed.",
            next_action: "Check that the URL is directly downloadable, publicly accessible, and in a supported audio format (WAV, MP3, FLAC).",
          };
        }

        const savedTrack = result.track as Record<string, any> | undefined;
        const trackId = savedTrack?.id || result.catalogue_match?.track_id;
        const completenessScore = typeof savedTrack?.completeness_score === "number" ? savedTrack.completeness_score : null;

        if (desk && trackId) {
          try {
            await saveAgentItem(desk.sb, {
              userId: desk.userId,
              deskId: desk.deskId,
              conversationId: desk.conversationId,
              type: "doc",
              title: `${title || savedTrack?.title || "Audio Track"} — Catalogue Entry`,
              body: `Catalogue Track ID: ${trackId}\nSHA-256: ${result.asset.sha256}\nCompleteness: ${completenessScore === null ? "unknown" : `${completenessScore}%`}\n\nView track in catalogue: /app/catalog`,
            });
          } catch { /* desk item save is non-blocking */ }
        }

        return {
          status: result.status,
          track_id: trackId,
          title: savedTrack?.title || title,
          completeness_score: completenessScore === null ? null : `${completenessScore}%`,
          asset_info: {
            mime_type: result.asset.mime_type,
            file_size_bytes: result.asset.file_size_bytes,
            sha256_hash: result.asset.sha256,
            duration: `${Math.round(result.asset.duration_ms / 1000)}s`,
            sample_rate: `${(result.asset.sample_rate_hz / 1000).toFixed(1)} kHz`,
            bit_depth: result.asset.bit_depth,
          },
          extracted_metadata: {
            bpm: result.extracted_metadata.bpm?.value ?? null,
            musical_key: result.extracted_metadata.musical_key?.value ?? null,
            isrc: result.extracted_metadata.isrc?.value ?? null,
            genre: result.extracted_metadata.genre?.value ?? null,
          },
          metadata_sources: result.extracted_metadata,
          data_quality_issues: result.data_quality_issues,
          ai_evaluation: result.ai_evaluation,
          next_action: "Review extracted metadata and add publishing & master split schedules.",
          view_url: "/app/catalog",
        };
      } catch (err) {
        return {
          status: "failed",
          error: err instanceof Error ? err.message : "Audio ingestion failed.",
        };
      }
    },
  });
}

/**
 * Catana Master Catalogue: Split Sheet Engine Tool.
 * Enforces strict dual-rights pools (Publishing 100.00% and Masters 100.00%).
 * Generates official printable split sheet documents and verifies contributor credentials.
 */
export function createSplitSheetTool(desk?: DeskSaveContext, gate?: SkillGate) {
  return tool({
    description:
      "Manage music split sheets for the Catana Master Catalogue. " +
      "Enforces strict separation of Composition/Publishing (100.00%) from Sound Recording/Master (100.00%). " +
      "Checks supplied contributor shares and missing fields, and generates unsigned printable HTML review drafts. " +
      "Does not verify identity, PRO membership, ownership or signatures, and does not send e-sign envelopes.",
    inputSchema: z.object({
      trackId: z.string().optional().describe("Existing catalogue track ID to attach split sheet to."),
      workTitle: z.string().describe("Song or composition title."),
      artistName: z.string().optional().describe("Primary recording artist name."),
      publishingSplits: z.array(
        z.object({
          contributor_name: z.string().describe("Professional or display name."),
          legal_name: z.string().optional().describe("Legal full name for contracts."),
          email: z.string().email().optional().describe("Email for signature delivery."),
          role: z.string().describe("Role, e.g. 'Songwriter', 'Composer', 'Lyricist', 'Producer-Songwriter'."),
          total_composition_share_percent: z.number().min(0).max(100).describe("Percentage share of composition (must sum to 100.00 across all writers)."),
          pro_affiliation: z.string().optional().describe("PRO, e.g. 'ASCAP', 'BMI', 'SESAC', 'SOCAN'."),
          pro_cae_ipi: z.string().optional().describe("PRO IPI or CAE number."),
          publisher_name: z.string().optional().describe("Publishing company name."),
        })
      ).describe("Composition / Publishing ownership schedule (must equal exactly 100.00%)."),
      masterSplits: z.array(
        z.object({
          contributor_name: z.string().describe("Professional or display name."),
          legal_name: z.string().optional().describe("Legal full name for contracts."),
          email: z.string().email().optional().describe("Email for signature delivery."),
          role: z.string().describe("Role, e.g. 'Primary Artist', 'Producer', 'Label', 'Featured Artist'."),
          ownership_percent: z.number().min(0).max(100).describe("Percentage share of master recording (must sum to 100.00 across all master owners)."),
          revenue_share_percent: z.number().min(0).max(100).optional().describe("Revenue share percentage (if different from ownership)."),
        })
      ).describe("Sound Recording / Master ownership schedule (must equal exactly 100.00%)."),
      action: z.enum(["validate_only", "save_draft", "generate_document"]).default("validate_only"),
      skill: skillArg,
    }),
    execute: async ({ trackId, workTitle, artistName, publishingSplits, masterSplits, action, skill }) => {
      const blocked = await gateDeliverable(gate, skill);
      if (blocked) return blocked;

      const { validateSplits, generateSplitSheetHtml } = await import("@/lib/catana/split-sheets");

      const pubEntries = publishingSplits.map((p) => ({
        contributor_name: p.contributor_name,
        legal_name: p.legal_name,
        email: p.email,
        role: p.role,
        writer_share_percent: p.total_composition_share_percent,
        publisher_share_percent: 0,
        total_composition_share_percent: p.total_composition_share_percent,
        pro_affiliation: p.pro_affiliation,
        pro_cae_ipi: p.pro_cae_ipi,
        publisher_name: p.publisher_name,
      }));

      const masterEntries = masterSplits.map((m) => ({
        contributor_name: m.contributor_name,
        legal_name: m.legal_name,
        email: m.email,
        role: m.role,
        ownership_percent: m.ownership_percent,
        revenue_share_percent: m.revenue_share_percent ?? m.ownership_percent,
      }));

      const validation = validateSplits(pubEntries, masterEntries);
      const isBothValid = validation.is_publishing_valid && validation.is_master_valid;

      const missingSigners = [
        ...pubEntries.filter((p) => !p.legal_name || !p.pro_affiliation).map((p) => `${p.contributor_name} (Missing legal name or PRO)`),
        ...masterEntries.filter((m) => !m.legal_name).map((m) => `${m.contributor_name} (Missing legal name)`),
      ];

      if (action === "validate_only" || !isBothValid) {
        return {
          valid: isBothValid,
          publishing_total: `${validation.publishing_total.toFixed(2)}%`,
          master_total: `${validation.master_total.toFixed(2)}%`,
          is_publishing_valid: validation.is_publishing_valid,
          is_master_valid: validation.is_master_valid,
          errors: validation.errors,
          missing_signers: missingSigners,
          recommendation: isBothValid
            ? "Both numerical schedules equal 100.00%. This does not verify ownership, consent, legal names, PRO membership or signatures. Review any missing fields before using a draft."
            : "Resolve split discrepancies before finalizing.",
        };
      }

      // Generate HTML split sheet
      const draftPayload = {
        id: trackId || `draft_${Date.now()}`,
        track_id: trackId || "unattached",
        composition_title: workTitle,
        recording_title: workTitle,
        artist_name: artistName || "Not supplied",
        created_at: new Date().toISOString(),
        governing_jurisdiction: "Not supplied",
        publishing_splits: pubEntries,
        master_splits: masterEntries,
        agreements: [],
        validation,
      };

      const htmlDoc = generateSplitSheetHtml(draftPayload);
      const { splitSheetReviewMarkdown } = await import("@/lib/catana/split-review");
      const reviewMarkdown = splitSheetReviewMarkdown(draftPayload);

      let catalogSaved = false;
      if (action === "save_draft") {
        if (!trackId || !gate?.sb || !gate?.userId) return { status: "failed", action_completed: null, error: "Sign in and choose a catalog track before saving a split draft." };
        const { saveCatalogSplitDraft } = await import("@/lib/catana/chat-split-draft");
        const saved = await saveCatalogSplitDraft(gate.sb, gate.userId, trackId, pubEntries, masterEntries);
        if (!saved.saved) return { status: "failed", action_completed: null, error: saved.error };
        catalogSaved = true;
      }

      let libraryItemId: string | null = null;
      if (desk) {
        try {
          libraryItemId = await saveAgentItem(desk.sb, {
            userId: desk.userId,
            deskId: desk.deskId,
            conversationId: desk.conversationId,
            type: "doc",
            title: `${workTitle} - Unsigned Split Sheet Draft`,
            body: reviewMarkdown,
          });
        } catch { /* desk save non-blocking */ }
      }

      return {
        valid: true,
        action_completed: action,
        signed: false,
        catalog_saved: catalogSaved,
        library_saved: Boolean(libraryItemId),
        library_item_id: libraryItemId,
        document_html: htmlDoc,
        document_markdown: reviewMarkdown,
        work_title: workTitle,
        publishing_total: "100.00%",
        master_total: "100.00%",
        publishing_contributors: pubEntries.length,
        master_contributors: masterEntries.length,
        missing_legal_names_or_pro: missingSigners,
        document_preview_ready: true,
        view_url: catalogSaved ? `/api/catalog/splits/${trackId}/document` : undefined,
        next_steps: [
          "Confirm legal names and PRO IPI numbers for all contributors",
          "Review the unsigned draft with every party. Arrange signatures through an available signing process; no envelope has been sent.",
        ],
      };
    },
  });
}

/**
 * Catana Master Catalogue: Export Tool.
 * Exports the comprehensive master catalogue spreadsheet (all 18 tab columns)
 * including valuation multiples, publishing & master ownership, and agreements.
 */
export function createCatalogueExportTool(gate?: SkillGate) {
  return tool({
    description:
      "Export the artist's full music catalogue workbook/spreadsheet according to the Master Catalogue Template standard. " +
      "Includes all 18 tab columns: Song Details, Features, Producers, Writers, Credits, Release Dates, DSP Links, BPM, Key, " +
      "Frequency/Sample Rate, Bit Depth, Format, Style, Genre, ISRC, UPC, Publishing Splits, Master Splits, Agreements, " +
      "Completeness Score, Sync Status, and Estimated Catalogue Valuation ($). Use format json to READ saved records inline with sources, analysis and rights. Optional trackId selects one owned record. Never fetch private export URLs through a public-page reader.",
    inputSchema: z.object({
      trackId: z.string().uuid().optional().describe("Read one existing owned record by ID, not a new upload."),
      format: z.enum(["csv", "json"]).default("csv").describe("Export format: 'csv' for spreadsheet workbook or 'json' for raw API database archive."),
    }),
    execute: async ({ format, trackId }) => {
      if (!gate?.sb || !gate?.userId) {
        return { error: "Account storage is unavailable. Sign in to export catalogue." };
      }

      try {
        const scopeError = await catalogScopeError(gate.sb,gate.userId);
        if (scopeError) return scopeError;
        const { data: tracks, error } = await gate.sb
          .from("catalog_tracks")
          .select("*")
          .eq("user_id", gate.userId)
          .order("created_at", { ascending: false });

        if (error || !tracks) {
          return { error: `Catalogue export failed: ${error?.message || "No tracks found"}` };
        }

        const selected = trackId ? tracks.filter(t => t.id === trackId) : tracks;
        if (trackId && !selected.length) return { error: "Track not found in your catalogue.", track_count: 0 };
        if (format === "json") {
          return {
            format: "json", track_count: selected.length,
            records: selected.slice(0, 50), records_truncated: selected.length > 50,
            download_url: "/api/catalog/export?format=json",
            download_scope: "Full owned catalogue, not just the selected record.",
            summary: "Read saved catalogue records. Analysis is indicative; missing rights/identifiers remain unknown. No upload, registry check or metadata update occurred.",
            evidence_limits: "Matching size, duration, title or PCM estimates are NOT a file fingerprint. Only a recorded full-file SHA-256 match proves identical bytes, never authorship or rights. Never suggest 100% ownership or composition N/A without supplied rights evidence. Missing rights and splits stay unknown even for a test tone. Old saved analysis can be stale and does not prove the current analyzer was run.",
          };
        }
        const { generateCatalogueCsv, estimateTrackValuation } = await import("@/lib/catana/export-spreadsheet");

        let totalValuationUsd = 0; let completeValuation = true; let completeRoyalties = true;
        let totalAnnualRoyaltiesUsd = 0;
        tracks.forEach((t) => {
          const val = estimateTrackValuation(t);
          if (val.catalogueValuationUsd === null) completeValuation = false; else totalValuationUsd += val.catalogueValuationUsd;
          if (val.estimatedAnnualRoyaltiesUsd === null) completeRoyalties = false; else totalAnnualRoyaltiesUsd += val.estimatedAnnualRoyaltiesUsd;
        });

        if (format === "csv") {
          const csvData = generateCatalogueCsv(tracks);
          return {
            format: "csv",
            track_count: tracks.length,
            total_catalogue_valuation_usd: completeValuation ? `$${totalValuationUsd.toLocaleString()}` : null,
            total_est_annual_royalties_usd: completeRoyalties ? `$${totalAnnualRoyaltiesUsd.toLocaleString()}` : null,
            download_url: "/api/catalog/export?format=csv",
            csv_preview: csvData.split("\r\n").slice(0, 5).join("\n"),
            summary: `Exported ${tracks.length} tracks. Unknown royalties, ownership and values remain unknown. Any supplied valuation is illustrative, not an appraisal.`,
          };
        } else {
          return {
            format: "json",
            track_count: tracks.length,
            total_catalogue_valuation_usd: completeValuation ? totalValuationUsd : null,
            download_url: "/api/catalog/export?format=json",
            summary: `Exported ${tracks.length} tracks to JSON catalogue archive.`,
          };
        }
      } catch (err) {
        return { error: err instanceof Error ? err.message : "Export failed." };
      }
    },
  });
}

export const CONTRACT_TOOL_NAME = "create_contract";

export function createContractTool(desk?: DeskSaveContext, gate?: SkillGate) {
  return tool({
    description:
      "Generate a legally vetted music contract or agreement (split-sheet-agreement, master-sync-license, producer-work-for-hire, artist-management-agreement, live-performance-contract, mechanical-license, side-artist-release, music-video-work-for-hire, music-collaboration-nda, exclusive-distribution-agreement).",
    inputSchema: z.object({
      slug: z.string().describe("Contract template slug"),
      variables: z.record(z.string(), z.string()).optional().describe("Key-value variables for the contract"),
    }),
    execute: async ({ slug, variables = {} }) => {
      try {
        const { buildContract } = await import("@/lib/contracts/engine");
        const audit = buildContract(slug, variables);
        if (!audit) {
          return { error: `Contract template '${slug}' not found.` };
        }

        // Save to desk library if desk context is provided
        if (desk?.sb && desk.userId && desk.deskId) {
          await saveAgentItem(desk.sb, {
            userId: desk.userId,
            deskId: desk.deskId,
            conversationId: desk.conversationId,
            type: "contract",
            title: audit.template.title,
            body: audit.markdown,
          });
        }

        return {
          title: audit.template.title,
          slug: audit.template.slug,
          isComplete: audit.isComplete,
          validationScore: audit.validationScore,
          warnings: audit.warnings,
          previewMarkdown: audit.markdown.slice(0, 500) + "\n...",
          summary: `Generated '${audit.template.title}' with a validation score of ${audit.validationScore}/100.`,
        };
      } catch (err) {
        return { error: err instanceof Error ? err.message : "Contract generation failed." };
      }
    },
  });
}
