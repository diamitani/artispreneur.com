/**
 * One set of functions behind both doors. REST routes and MCP tools call
 * these, so `/v1/venues?city=chicago` and the `find_venues` tool always
 * return the same rows (the plan's Phase 1 "done when").
 */
import { z } from "zod";
import { callPublicTool } from "@/lib/mcp/public";
import { ROSTR_AGENTS } from "@/lib/rostr/agents";
import { DESK_KINDS } from "@/lib/desks/config";
import { toDirectoryRecord, toSpineRecord } from "./envelope";
import type { SpineStore } from "./store";

export const PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;
const VENUE_CATEGORIES = ["Venues"];

const paging = {
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(PAGE_SIZE),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
};
const text = (max: number) => z.string().trim().min(1).max(max);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "use YYYY-MM-DD");

export const schemas = {
  search: z.object({
    q: text(80),
    type: z.enum(["all", "venue", "contact", "event", "opportunity"]).default("all"),
    city: text(60).optional(),
    state: text(30).optional(),
    ...paging,
  }),
  venues: z.object({ q: text(80).optional(), city: text(60).optional(), state: text(30).optional(), genre: text(40).optional(), ...paging }),
  contacts: z.object({
    q: text(80).optional(),
    category: text(40).optional(),
    city: text(60).optional(),
    state: text(30).optional(),
    genre: text(40).optional(),
    ...paging,
  }),
  events: z.object({ q: text(80).optional(), city: text(60).optional(), state: text(30).optional(), genre: text(40).optional(), from: isoDate.optional(), to: isoDate.optional(), ...paging }),
  opportunities: z.object({
    q: text(80).optional(),
    type: z.enum(["grant", "showcase", "festival", "sync", "residency", "job", "other"]).optional(),
    city: text(60).optional(),
    state: text(30).optional(),
    genre: text(40).optional(),
    ...paging,
  }),
  listSkills: z.object({ desk: z.enum(DESK_KINDS).optional() }),
  getSkill: z.object({ slug: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/) }),
  reportIssue: z.object({
    record_id: z.string().trim().max(80).optional(),
    record_type: z.enum(["venue", "contact", "event", "opportunity", "skill", "agent_run", "other"]).optional(),
    kind: z.enum(["wrong_data", "bad_output", "opt_out", "other"]),
    message: text(2000),
    reporter_contact: z.string().trim().max(200).optional(),
  }),
};

export type ToolName = "search" | "venues" | "contacts" | "events" | "opportunities";

function pageInfo(limit: number, offset: number, returned: number, total: number | null) {
  return { limit, offset, returned, total, next_offset: returned === limit ? offset + limit : null };
}

const CONTACTS_NOTE =
  "Public fields only. Emails and phone numbers are never returned on the free tier; member keys arrive in a later phase.";

export async function findVenues(store: SpineStore, input: z.infer<typeof schemas.venues>) {
  const page = await store.searchDirectory({ ...input, categories: VENUE_CATEGORIES });
  return {
    results: page.rows.map((r) => toDirectoryRecord(r)),
    page: pageInfo(input.limit, input.offset, page.rows.length, page.total),
  };
}

export async function findContacts(store: SpineStore, input: z.infer<typeof schemas.contacts>) {
  const page = await store.searchDirectory({
    q: input.q,
    city: input.city,
    state: input.state,
    genre: input.genre,
    limit: input.limit,
    offset: input.offset,
    ...(input.category ? { categories: [input.category] } : { excludeCategories: VENUE_CATEGORIES }),
  });
  return {
    results: page.rows.map((r) => toDirectoryRecord(r)),
    page: pageInfo(input.limit, input.offset, page.rows.length, page.total),
    note: CONTACTS_NOTE,
  };
}

function notice(unavailable: string | undefined, kind: string) {
  return unavailable ? { notice: `No ${kind} are loaded yet. This dataset goes live when ingestion starts.` } : {};
}

export async function findEvents(store: SpineStore, input: z.infer<typeof schemas.events>) {
  const page = await store.listEvents(input);
  return {
    results: page.rows.map((r) => toSpineRecord("event", r)),
    page: pageInfo(input.limit, input.offset, page.rows.length, page.total),
    ...notice(page.unavailable, "events"),
  };
}

export async function findOpportunities(store: SpineStore, input: z.infer<typeof schemas.opportunities>) {
  const page = await store.listOpportunities(input);
  return {
    results: page.rows.map((r) => toSpineRecord("opportunity", r)),
    page: pageInfo(input.limit, input.offset, page.rows.length, page.total),
    ...notice(page.unavailable, "opportunities"),
  };
}

/** One search across every public domain. Each domain is queried with the
 * same term; results keep their domain's order (verified first). */
export async function searchAll(store: SpineStore, input: z.infer<typeof schemas.search>) {
  const want = (t: string) => input.type === "all" || input.type === t;
  const per = input.type === "all" ? Math.max(5, Math.ceil(input.limit / 4)) : input.limit;
  const base = { q: input.q, city: input.city, state: input.state, limit: per, offset: input.offset };
  const [venues, contacts, events, opps] = await Promise.all([
    want("venue") ? findVenues(store, base) : null,
    want("contact") ? findContacts(store, base) : null,
    want("event") ? findEvents(store, base) : null,
    want("opportunity") ? findOpportunities(store, base) : null,
  ]);
  const results = [venues, contacts, events, opps].flatMap((r): unknown[] => r?.results ?? []).slice(0, input.limit);
  const notices = [events, opps].map((r) => (r && "notice" in r ? r.notice : null)).filter(Boolean);
  return {
    query: input.q,
    results,
    counts: {
      venue: venues?.page.total ?? null,
      contact: contacts?.page.total ?? null,
      event: events?.page.total ?? null,
      opportunity: opps?.page.total ?? null,
    },
    ...(notices.length ? { notices } : {}),
    note: CONTACTS_NOTE,
  };
}

/** Skills come from the same allowlisted public catalog as the site's /mcp. */
export function listSkills(input: z.infer<typeof schemas.listSkills>) {
  return callPublicTool("list_skills", input.desk ? { desk: input.desk } : {}).structuredContent;
}

export function getSkill(input: z.infer<typeof schemas.getSkill>) {
  const r = callPublicTool("get_skill", input);
  return { found: !r.isError, ...r.structuredContent };
}

/** The durable, server-side agents (compiled from agents/<slug>/). */
export function listRunnableAgents() {
  return ROSTR_AGENTS.map((a) => ({
    slug: a.slug,
    skill: a.manifest.skillName,
    max_steps: a.manifest.maxSteps,
    tools: a.manifest.allowedTools,
    completion_criteria: a.manifest.completionCriteria,
    runs: "internal only (artispreneur.com checks the artist's plan first)",
  }));
}

export async function reportIssue(store: SpineStore, input: z.infer<typeof schemas.reportIssue>, client: string) {
  const { id } = await store.insertIssue({
    record_id: input.record_id ?? null,
    record_type: input.record_type ?? null,
    kind: input.kind,
    message: input.message,
    reporter_contact: input.reporter_contact ?? null,
    client,
  });
  return { received: true, issue_id: id, triage: "Every report is reviewed by a person. Opt-outs are honored within 7 days." };
}
