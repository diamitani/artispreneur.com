/**
 * Chat tools for the Artispreneur workspace agent (Vercel AI SDK v7).
 *
 * Built with `tool()` from the "ai" package and executed server-side inside
 * /api/chat. Patrick's access tiers are enforced here, not by the model:
 * the tool only ever sees the rows the caller's tier allows.
 */
import { tool } from "ai";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createServiceClient,
  getRequestUser,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { searchDirectory } from "@/lib/directory";

export interface ChatToolContext {
  sb: SupabaseClient;
  authed: boolean;
}

/** Resolve auth + service client once per chat request. */
export async function getChatToolContext(): Promise<ChatToolContext | null> {
  if (!isSupabaseConfigured()) return null;
  const user = await getRequestUser();
  return { sb: createServiceClient(), authed: user !== null };
}

function compactRow(
  r: Record<string, unknown>,
  authed: boolean,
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
  };
  if (authed) {
    row.contact_email = r.contact_email ?? null;
    row.contact_phone = r.contact_phone ?? null;
  }
  return row;
}

/**
 * Live search over the Artispreneur industry directory (41,810 listings:
 * venues, studios, playlist curators, press, radio, and more).
 */
export function createDirectorySearchTool(ctx: ChatToolContext) {
  return tool({
    description:
      "Search the Artispreneur industry directory — real venues, studios, playlist curators, press outlets, radio stations, and music-industry contacts. Use this whenever the artist wants to FIND or REACH someone: venues in a city, studios nearby, curators for a genre, press to pitch, booking targets. Never invent venue or contact names from training data; search first. Returns matching listings with names, locations, categories, URLs, descriptions, and (for signed-in artists) contact details.",
    inputSchema: z.object({
      query: z
        .string()
        .min(1)
        .max(120)
        .describe(
          "Free-text search across names, cities, descriptions, and URLs. E.g. 'Chicago venues', 'hip-hop playlist curators', 'recording studios'.",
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
        { authed: ctx.authed },
      );
      return {
        total_matches: page.total,
        tier: ctx.authed ? "authed" : "public",
        note: ctx.authed
          ? "Contact details included — the artist is signed in."
          : "Public tier — contact details withheld; invite the artist to sign in for contacts.",
        results: page.results.map((r) =>
          compactRow(r as unknown as Record<string, unknown>, ctx.authed),
        ),
      };
    },
  });
}

export const DIRECTORY_TOOL_NAME = "search_directory";
export const DOCUMENT_TOOL_NAME = "create_document";

const MAX_DOC_CHARS = 20000;

/**
 * Produce a finished deliverable document (EPK, bio, rollout plan, pitch
 * list, budget, ...). The document renders in chat as a download card —
 * this is how a "skill" completes: talk through the work, then call this
 * tool with the final artifact. Markdown only.
 */
export function createDocumentTool() {
  return tool({
    description:
      "Create the finished deliverable document for the service you're running — the EPK, bio, rollout plan, pitch list, budget, checklist, or whatever the artist asked you to produce. Call this ONCE the work is complete and you have everything you need (ask the artist for missing facts first — never invent their name, credits, links, or numbers). The document appears in chat as a download card. Write it in clean Markdown with headings.",
    inputSchema: z.object({
      title: z
        .string()
        .min(1)
        .max(120)
        .describe("Document title, e.g. 'Luna Ray — EPK'."),
      content: z
        .string()
        .min(50)
        .max(MAX_DOC_CHARS)
        .describe(
          "The complete document in Markdown. Headings, lists, bold — ready to send to a booker or post. No placeholders like [YOUR NAME]; if a fact is missing, ask first.",
        ),
    }),
    execute: async ({ title, content }) => {
      const cleanTitle = title.trim().slice(0, 120) || "Untitled document";
      const cleanContent = content.slice(0, MAX_DOC_CHARS);
      return {
        document_id: `doc-${Date.now().toString(36)}`,
        title: cleanTitle,
        format: "markdown",
        char_count: cleanContent.length,
        content: cleanContent,
        note: "Rendered in chat as a download card. Summarize what you made in one or two sentences — do NOT paste the whole document into chat.",
      };
    },
  });
}
