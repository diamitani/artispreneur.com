/** Public, read-only MCP. Deliberately has no auth, DB, AI or workforce imports. */
import { DESKS, DESK_KINDS, type DeskKind } from "@/lib/desks/config";
import { projectRoyalties, type ProjectionInput } from "@/lib/royalty-check/projection";
import { getSkill, getSkills } from "@/lib/skills/catalog";
import { EPK_VARIANT_IDS, type EpkVariant } from "@/lib/epk/variants";
import { DESK_PROMPTS, epkOutline, findSkills, planRelease } from "./public-outcomes";
import { z } from "zod";

export const PROTOCOL_VERSIONS = ["2025-03-26", "2025-06-18", "2025-11-25"] as const;
const MAX_BODY_BYTES = 16_384;
export const DRAFT_NOTE = "Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.";
export const SERVER_VERSION = "1.4.0";
/**
 * Pricing ladder (Patrick, 2026-10-28). Static on purpose: this public
 * server has no DB, Stripe, or product-catalog imports, so it cannot read
 * lib/products.ts at runtime. Supersedes all prior pricing. WS4 owns the Stripe/product records and must keep them
 * in agreement with these figures. Label is planned and waitlist only, so
 * its price is a displayed planned price, not a checkout price.
 */
export const PRICING_LADDER = {
  currency: "usd",
  canonical_page: "/pricing",
  tiers: [
    { slug: "free", name: "Free", price: "$0", price_cents: 0, billing: "forever", availability: "available", note: "Free forever." },
    { slug: "all_access", name: "All-Access", price: "$20", price_cents: 2000, billing: "monthly", availability: "available", note: "Billed monthly. Every skill and every download included. AI usage is your own key (free) or credits at model cost plus 30%." },
    { slug: "pro", name: "Pro", price: "$200", price_cents: 20000, billing: "monthly", availability: "available", note: "Billed monthly. Includes everything in All-Access, plus 20x token capacity, priority processing and expanded allowances." },
    { slug: "label", name: "Label", price: "$25", price_cents_per_seat: 2500, billing: "monthly, per seat", availability: "planned", note: "Planned and waitlist only, not available for purchase." },
  ],
} as const;
const desk = z.enum(DESK_KINDS);
const status3 = z.enum(["ready", "missing", "unknown"]);
const readinessSchema = z.object({
  master: status3,
  artwork: status3,
  metadata: status3,
  rights: status3,
  distribution: status3,
  promotion: status3,
}).strict();
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const projectionSchema = z.object({ streams: z.array(z.object({ id: z.enum(["master", "mechanical", "performance", "soundexchange"]), monthlyUses: z.number().finite().min(0).max(1e10), ratePerUse: z.number().finite().min(0).max(1000), ownershipPercent: z.number().finite().min(0).max(100) }).strict()).length(4), monthlyGrowthPercent: z.number().finite().min(-100).max(100), months: z.number().int().min(1).max(12) }).strict();
const schemas = {
  royalty_projection_calculator: projectionSchema,
  get_pricing: z.object({}).strict(),
  check_release_readiness: readinessSchema,
  list_desks: z.object({}).strict(),
  list_skills: z.object({ desk: desk.optional() }).strict(),
  get_skill: z.object({ slug: z.string().min(1).max(100) }).strict(),
  get_desk_prompt: z.object({ desk, starter_index: z.number().int().min(0).max(20) }).strict(),
  find_skills: z.object({ need: z.string().trim().min(3).max(200), desk: desk.optional(), limit: z.number().int().min(1).max(10).optional() }).strict(),
  plan_release: z.object({ release_date: isoDate, as_of: isoDate.optional() }).strict(),
  get_epk_outline: z.object({ audience: z.enum(EPK_VARIANT_IDS as [EpkVariant, ...EpkVariant[]]) }).strict(),
};
const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

/* JSON Schema helpers for inputSchema/outputSchema. */
const str = { type: "string" } as const;
const int = { type: "integer" } as const;
const strArr = { type: "array", items: str } as const;
const obj = (properties: Record<string, unknown>, required = Object.keys(properties)) => ({ type: "object", additionalProperties: false, properties, required });
const deskEnum = { type: "string", enum: [...DESK_KINDS] };
const skillSummary = obj({ slug: str, name: str, desk: str, category: str, tagline: str });
const starterFields = { title: str, prompt: str, execution: { type: "string", const: "instructions_only" }, outside_app: str };

export const PUBLIC_TOOLS = [
  {
    name: "get_pricing", title: "Artispreneur pricing",
    description: "Current Artispreneur subscription pricing. Use when someone asks what Artispreneur costs or which plans exist. Free is $0 forever. All-Access is $20 per month, billed monthly. Pro is $200 per month, billed monthly, and includes everything in All-Access, plus 20x token capacity, priority processing and expanded allowances. Label is planned and waitlist only at $25 per seat per month, billed monthly, and is not available for purchase. See /pricing for current access.",
    inputSchema: obj({}),
    outputSchema: obj({ currency: str, canonical_page: str, tiers: { type: "array", items: { type: "object", additionalProperties: true, properties: { slug: str, name: str, price: str, billing: str, availability: str, note: str }, required: ["slug", "name", "price", "billing", "availability", "note"] } } }),
  },
  {
    name: "check_release_readiness",
    title: "Check music release readiness",
    description: "Evaluate six artist-supplied release checkpoints using Artispreneur's fixed checklist. Use when an artist asks whether a release is ready. Returns missing and unconfirmed steps with next actions. Does not verify rights, contact a distributor, save data or schedule a release. Use unknown rather than infer a status; do not send names, audio, contracts or account credentials.",
    inputSchema: obj(Object.fromEntries(["master", "artwork", "metadata", "rights", "distribution", "promotion"].map((key) => [key, { type: "string", enum: ["ready", "missing", "unknown"] }]))),
    outputSchema: obj({
      rubric_version: str,
      status: { type: "string", enum: ["checklist_complete", "needs_action", "needs_confirmation"] },
      ready_count: { type: "integer", minimum: 0, maximum: 6 },
      total_count: { type: "integer", const: 6 },
      checks: { type: "array", items: obj({ key: str, status: { type: "string", enum: ["ready", "missing", "unknown"] }, next_action: str }) },
      limitations: str,
    }),
  },
  {
    name: "list_desks", title: "List artist desks",
    description: "List the seven agents on an artist's Artispreneur AI team (Manager, Business Manager, Publicist, Release Manager, Booking Agent, Content Director, Outreach Manager; ids main, business, press, release, booking, content, outreach) with taglines and numbered starter prompts. No account data.",
    inputSchema: obj({}),
    outputSchema: obj({ desks: { type: "array", items: obj({ kind: str, name: str, tagline: str, starters: { type: "array", items: obj({ index: int, title: str }) } }) } }),
  },
  {
    name: "list_skills", title: "List public artist skills",
    description: "List all allowlisted public artist skills, optionally by desk. Use find_skills instead when the artist describes a specific need. Not workforce role packs.",
    inputSchema: obj({ desk: deskEnum }, []),
    outputSchema: obj({ skills: { type: "array", items: skillSummary } }),
  },
  {
    name: "get_skill", title: "Get artist skill playbook",
    description: "Retrieve a public skill's inputs, steps, guardrails and draft-first playbook by slug (from find_skills or list_skills). Does not execute it, spend credits or save anything.",
    inputSchema: obj({ slug: { type: "string", minLength: 1, maxLength: 100 } }),
    outputSchema: obj({ slug: str, name: str, desk: str, inputs: strArr, deliverables: strArr, steps: strArr, guardrails: strArr, playbook: str, starter: str, execution: { type: "string", const: "instructions_only" }, outside_app: str }),
  },
  {
    name: "get_desk_prompt", title: "Get desk starter prompt",
    description: "Retrieve an artist desk starter by its zero-based index (from list_desks) for drafting in this conversation. Does not run the desk.",
    inputSchema: obj({ desk: deskEnum, starter_index: { type: "integer", minimum: 0, maximum: 20 } }),
    outputSchema: obj({ desk: str, ...starterFields }),
  },
  {
    name: "plan_release", title: "Plan a music release timeline",
    description: "Build a dated release checklist counted back from a release date: asset lock, metadata and splits, distributor upload, Spotify editorial pitch, pre-save, content, outreach, royalties registration, release day and the first 30 days. Use when an artist has a release date (or wants one checked). Flags dates that miss the 2–4 week distributor lead time or the 7-day editorial pitch window. Each step links public skills for get_skill. Send only dates; nothing is scheduled or submitted.",
    inputSchema: obj({
      release_date: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "Planned release date, YYYY-MM-DD." },
      as_of: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "Optional planning date, YYYY-MM-DD. Defaults to today (UTC)." },
    }, ["release_date"]),
    outputSchema: obj({
      release_date: str, as_of: str, days_until_release: int,
      timeline_status: { type: "string", enum: ["on_track", "tight", "at_risk"] },
      milestones: { type: "array", items: obj({ key: str, title: str, due_date: { type: ["string", "null"] }, status: { type: "string", enum: ["upcoming", "due_soon", "passed", "undated"] }, timing: str, action: str, skills: strArr }) },
      warnings: strArr, lead_time_basis: str, limitations: str,
    }),
  },
  {
    name: "find_skills", title: "Find artist skills for a need",
    description: "Search Artispreneur's public artist skills by a plain-language need, such as 'register my songs for royalties', 'pitch playlists' or 'set up an LLC'. Use this before list_skills when the artist describes a goal. Returns ranked matches with deliverables and a starter prompt; then call get_skill. Do not include personal details in the query.",
    inputSchema: obj({
      need: { type: "string", minLength: 3, maxLength: 200, description: "What the artist wants to get done." },
      desk: { ...deskEnum, description: "Optional desk filter." },
      limit: { type: "integer", minimum: 1, maximum: 10, description: "Maximum results (default 5)." },
    }, ["need"]),
    outputSchema: obj({
      query_terms: strArr,
      results: { type: "array", items: obj({ slug: str, name: str, desk: str, category: str, tagline: str, typical_minutes: { type: "number" }, deliverables: strArr, starter: str, score: int, matched_terms: strArr }) },
      next_step: str,
    }),
  },
  {
    name: "get_epk_outline", title: "Get EPK outline for an audience",
    description: "Return the Artispreneur EPK structure for one audience (general, booking, partnerships, festival, release_campaign): ordered sections, required content, call to action, storyline beats, bio word targets, claims that need sources, and a fill-in markdown scaffold. Use before drafting an EPK in the conversation. Facts come only from the artist; nothing is built or saved.",
    inputSchema: obj({ audience: { type: "string", enum: [...EPK_VARIANT_IDS], description: "Who the EPK is for." } }),
    outputSchema: obj({
      audience: str, label: str, ordered_sections: strArr, required_content: strArr, cta: str, constraints: str,
      storyline_beats: { type: "array", items: obj({ beat: str, needs: str }) },
      bio_word_targets: obj({ short: int, standard: int, long: int }),
      claims_needing_sources: strArr, claim_policy: str, scaffold_markdown: str, related_skills: strArr, next_step: str,
    }),
  },
  {
    name: "royalty_projection_calculator", title: "Model a royalty scenario",
    description: "Calculate a 1-12-month modeled royalty scenario across four distinct rights streams from artist-supplied eligible uses, USD rates per use, ownership shares and monthly use growth. No benchmark rates, registry scan, money-owed claim, storage or external action. Month 1 is the baseline; total sums monthly compound-use scenarios. Do not include personal details or credentials. See /royalty-calculator for the interactive calculator.",
    inputSchema: obj({ streams: { type: "array", minItems: 4, maxItems: 4, items: obj({ id: { type: "string", enum: ["master", "mechanical", "performance", "soundexchange"] }, monthlyUses: { type: "number", minimum: 0, maximum: 1e10 }, ratePerUse: { type: "number", minimum: 0, maximum: 1000 }, ownershipPercent: { type: "number", minimum: 0, maximum: 100 } }) }, monthlyGrowthPercent: { type: "number", minimum: -100, maximum: 100 }, months: { type: "integer", minimum: 1, maximum: 12 } }),
    outputSchema: obj({ modelVersion: str, currency: str, baselineMonthly: { type: "number" }, total: { type: "number" }, finalMonth: { type: "number" }, baselineTotal: { type: "number" }, differenceFromFlat: { type: "number" }, monthly: { type: "array", items: obj({ month: int, amount: { type: "number" } }) }, formula: str, limitations: str }),
  },
].map((tool) => ({
  ...tool,
  annotations: { title: tool.title, ...annotations },
  securitySchemes: [{ type: "noauth" }],
  _meta: { securitySchemes: [{ type: "noauth" }] },
}));

// Reviewed public shop slugs only. New products require deliberate opt-in here.
// Never substitute a filesystem scan, agent registry, or role-pack loader.
export const PUBLIC_SKILL_SLUGS: readonly string[] = [
  "create-an-epk",
  "create-an-artist-bio",
  "create-brand-logo",
  "write-brand-guidelines",
  "create-split-sheet-agreement",
  "license-music",
  "get-ein",
  "create-llc",
  "create-c-corp",
  "open-business-bank-account",
  "manage-business-expenses",
  "file-business-taxes",
  "track-royalties-on-dsps",
  "write-a-business-plan",
  "register-with-pro",
  "register-tracks-with-pro",
  "claim-tracks-with-pro",
  "set-up-dsp",
  "release-music-with-dsp",
  "extract-metadata-from-track",
  "transcribe-lyrics",
  "upload-track-to-catalogue",
  "create-content-calendar",
  "generate-social-media-content",
  "create-lyric-video",
  "write-music-video-treatment",
  "upload-music-video-to-youtube",
  "analyze-social-media-engagement",
  "create-merch-designs",
  "set-up-merch-drop-shipping",
  "add-music-to-collaborative-playlist",
  "artist-profile",
  "artist-goals",
  "weekly-win-plan",
  "brand-positioning",
  "pr-campaign",
  "media-outreach",
  "playlist-outreach",
  "booking-outreach",
  "directory-search",
  "distribution-readiness",
  "royalty-readiness",
  "budget-planning",
  "contract-intake",
  "music-contract-agent",
  "legal-business-checklist",
  "knowledge-ingestion",
  "build-an-agent",
  "build-a-skill"
];
const RELEASE_ACTIONS = {
  master: "Confirm the final audio master meets your distributor's delivery specification.",
  artwork: "Confirm artwork meets distributor requirements and you have permission to use it.",
  metadata: "Check titles, artist credits, identifiers and explicit-content labels against your release record.",
  rights: "Confirm ownership, splits and any sample or cover permissions with the relevant rights holders; seek professional review when unsure.",
  distribution: "Confirm distributor delivery acceptance, destinations and release date. This check cannot inspect your distributor account.",
  promotion: "Prepare a rollout checklist with owners and dates for your chosen channels.",
} as const;
export function checkReleaseReadiness(input: unknown) {
  const facts = readinessSchema.parse(input);
  const checks = Object.entries(RELEASE_ACTIONS).map(([key, action]) => {
    const status = facts[key as keyof typeof RELEASE_ACTIONS];
    return { key, status, next_action: status === "ready" ? "Complete according to your supplied status; not independently verified." : action };
  });
  return {
    rubric_version: "2026-10-07.v1",
    status: checks.some((c) => c.status === "missing") ? "needs_action" : checks.some((c) => c.status === "unknown") ? "needs_confirmation" : "checklist_complete",
    ready_count: checks.filter((c) => c.status === "ready").length,
    total_count: 6,
    checks,
    limitations: "Self-reported checklist, not a launch approval or legal advice. No independent verification, account access, storage, file creation, scheduling or external action. A complete checklist does not guarantee distribution acceptance or release success.",
  };
}
function publicSkills() { return getSkills().filter((s) => PUBLIC_SKILL_SLUGS.includes(s.slug)); }
function toolResult(value: Record<string, unknown>, isError = false) {
  return { content: [{ type: "text", text: JSON.stringify(value) }], structuredContent: value, isError };
}
/**
 * Tool execution error (MCP 2025-11-25): actionable feedback the model can use to retry.
 * structuredContent carries { error, issues? } for existing in-repo consumers (account MCP,
 * data API); clients do not validate outputSchema against isError results.
 */
function toolError(message: string, issues?: { path: string; message: string }[]) {
  return toolResult(issues?.length ? { error: message, issues } : { error: message }, true);
}
export class UnknownToolError extends Error {}
export function callPublicTool(name: string, args: unknown) {
  if (!Object.prototype.hasOwnProperty.call(schemas, name)) throw new UnknownToolError("Unknown tool");
  const parsed = schemas[name as keyof typeof schemas].safeParse(args ?? {});
  if (!parsed.success) {
    return toolError(`Invalid arguments for ${name}. Fix the listed fields and retry.`, parsed.error.issues.slice(0, 10).map((i) => ({ path: i.path.join(".") || "(root)", message: i.code === "unrecognized_keys" ? "Unexpected field. Send only the documented arguments." : i.message })));
  }
  if (name === "royalty_projection_calculator") {
    try { const p = projectRoyalties(parsed.data as ProjectionInput); return toolResult({ modelVersion: p.modelVersion, currency: p.currency, baselineMonthly: p.baselineMonthly, total: p.total, finalMonth: p.finalMonth, baselineTotal: p.baselineTotal, differenceFromFlat: p.differenceFromFlat, monthly: p.monthly.map(m => ({ month: m.month, amount: m.amount })), formula: p.formula, limitations: p.limitations }); }
    catch (e) { return toolError(e instanceof Error ? e.message : "Check the scenario inputs."); }
  }
  if (name === "get_pricing") return toolResult({ currency: PRICING_LADDER.currency, canonical_page: PRICING_LADDER.canonical_page, tiers: PRICING_LADDER.tiers });
  if (name === "check_release_readiness") return toolResult(checkReleaseReadiness(parsed.data));
  if (name === "plan_release") {
    const plan = planRelease(parsed.data as { release_date: string; as_of?: string });
    if ("error" in plan && typeof plan.error === "string") return toolError(plan.error);
    return toolResult(plan as Record<string, unknown>);
  }
  if (name === "find_skills") {
    const a = parsed.data as { need: string; desk?: DeskKind; limit?: number };
    return toolResult(findSkills(publicSkills(), a.need, { desk: a.desk, limit: a.limit ?? 5 }));
  }
  if (name === "get_epk_outline") return toolResult(epkOutline((parsed.data as { audience: EpkVariant }).audience));
  if (name === "list_desks") return toolResult({ desks: DESK_KINDS.map((kind) => ({ kind, name: DESKS[kind].name, tagline: DESKS[kind].tagline, starters: DESKS[kind].starters.map((s, index) => ({ index, title: s.title })) })) });
  if (name === "list_skills") {
    const filter = (parsed.data as { desk?: DeskKind }).desk;
    return toolResult({ skills: publicSkills().filter((s) => !filter || s.desk === filter).map((s) => ({ slug: s.slug, name: s.name, desk: s.desk, category: s.category, tagline: s.tagline })) });
  }
  if (name === "get_skill") {
    const requested = getSkill((parsed.data as { slug: string }).slug);
    const s = requested && publicSkills().find((s) => s.slug === requested.slug);
    if (!s) return toolError("Public skill not found. Use find_skills or list_skills for supported slugs.");
    return toolResult({ slug: s.slug, name: s.name, desk: s.desk, inputs: s.inputs, deliverables: s.deliverables, steps: s.steps, guardrails: s.guardrails, playbook: s.playbook, starter: s.starter, execution: "instructions_only", outside_app: DRAFT_NOTE });
  }
  const a = parsed.data as { desk: DeskKind; starter_index: number };
  const starter = DESKS[a.desk].starters[a.starter_index];
  if (!starter) return toolError(`Starter not found. The ${DESKS[a.desk].name} agent has starters 0-${DESKS[a.desk].starters.length - 1}; use list_desks.`);
  return toolResult({ desk: a.desk, title: starter.title, prompt: starter.prompt, execution: "instructions_only", outside_app: DRAFT_NOTE });
}
/** MCP prompts: the public desk starters, usable as slash commands in clients that support prompts. */
export function listPublicPrompts() {
  return DESK_PROMPTS.map(({ name, title, description }) => ({ name, title, description }));
}
export function getPublicPrompt(name: string) {
  const p = DESK_PROMPTS.find((x) => x.name === name);
  if (!p) return null;
  return { description: p.description, messages: [{ role: "user", content: { type: "text", text: `${p.text}\n\n${DRAFT_NOTE}` } }] };
}
// Per-instance abuse guard, not a substitute for Vercel Firewall rate rules.
const buckets = new Map<string, { count: number; expires: number }>();
function withinRateLimit(req: Request): boolean {
  const now = Date.now();
  buckets.forEach((value, key) => { if (value.expires <= now) buckets.delete(key); });
  const key = (req.headers.get("x-vercel-forwarded-for") ?? req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim().slice(0, 100);
  const bucket = buckets.get(key);
  if (bucket) { bucket.count++; return bucket.count <= 60; }
  if (buckets.size >= 1000) return false;
  buckets.set(key, { count: 1, expires: now + 60_000 });
  return true;
}
const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
function json(value: unknown, status = 200) { return Response.json(value, { status, headers }); }
function rpcError(id: unknown, code: number, message: string, status = 200) { return json({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }, status); }
function allowedOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return true; // Non-browser remote clients do not send Origin.
  const own = new URL(req.url).origin;
  return [own, "https://www.artispreneur.com", "https://artispreneur.com", "https://chatgpt.com", "https://claude.ai", "https://claude.com"].includes(origin);
}
/** Stateless JSON-only subset of Streamable HTTP; no session storage or SSE. */
export async function handlePublicMcp(req: Request): Promise<Response> {
  if (!allowedOrigin(req)) return rpcError(null, -32600, "Origin not allowed", 403);
  if (!withinRateLimit(req)) return new Response(null, { status: 429, headers: { ...headers, "Retry-After": "60" } });
  if (req.method !== "POST") return new Response(null, { status: 405, headers: { ...headers, Allow: "POST" } });
  const version = req.headers.get("mcp-protocol-version");
  if (version && !PROTOCOL_VERSIONS.some((v) => v === version)) return rpcError(null, -32600, "Unsupported protocol version", 400);
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return rpcError(null, -32600, "Expected application/json", 415);
  const accept = req.headers.get("accept") ?? "";
  if (!accept.includes("application/json") || !accept.includes("text/event-stream")) return rpcError(null, -32600, "Accept must include application/json and text/event-stream", 406);
  if (Number(req.headers.get("content-length")) > MAX_BODY_BYTES) return rpcError(null, -32600, "Request too large", 413);
  // Read incrementally: do not allocate an unbounded body before checking size.
  const reader = req.body?.getReader();
  if (!reader) return rpcError(null, -32700, "Missing JSON body", 400);
  let text = "", bytes = 0;
  const decoder = new TextDecoder();
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > MAX_BODY_BYTES) { await reader.cancel(); return rpcError(null, -32600, "Request too large", 413); }
      text += decoder.decode(part.value, { stream: true });
    }
    text += decoder.decode();
  } catch { return rpcError(null, -32700, "Cannot read JSON body", 400); }
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return rpcError(null, -32700, "Invalid JSON", 400); }
  const envelope = z.object({ jsonrpc: z.literal("2.0"), id: z.union([z.string(), z.number().finite()]).optional(), method: z.string(), params: z.record(z.string(), z.unknown()).optional() }).strict().safeParse(raw);
  if (!envelope.success) return rpcError(null, -32600, "Invalid request", 400);
  const m = envelope.data;
  if (m.id === undefined) {
    if (["notifications/initialized", "notifications/cancelled"].includes(m.method)) return new Response(null, { status: 202, headers });
    return rpcError(null, -32600, "Unsupported notification", 400);
  }
  if (m.method === "initialize") {
    const p = z.object({ protocolVersion: z.string(), capabilities: z.record(z.string(), z.unknown()), clientInfo: z.object({ name: z.string(), version: z.string() }).passthrough() }).passthrough().safeParse(m.params);
    if (!p.success) return rpcError(m.id, -32602, "Invalid initialization parameters");
    const protocolVersion = PROTOCOL_VERSIONS.find((v) => v === p.data.protocolVersion) ?? "2025-11-25";
    return json({ jsonrpc: "2.0", id: m.id, result: { protocolVersion, capabilities: { tools: { listChanged: false }, prompts: { listChanged: false } }, serverInfo: { name: "artispreneur-public", title: "Artispreneur", version: SERVER_VERSION }, instructions: DRAFT_NOTE } });
  }
  if (m.method === "ping") return json({ jsonrpc: "2.0", id: m.id, result: {} });
  if (m.method === "tools/list") {
    if (m.params?.cursor !== undefined) return rpcError(m.id, -32602, "No pagination cursor supported");
    return json({ jsonrpc: "2.0", id: m.id, result: { tools: PUBLIC_TOOLS } });
  }
  if (m.method === "tools/call") {
    const p = z.object({ name: z.string(), arguments: z.unknown().optional(), _meta: z.record(z.string(), z.unknown()).optional() }).strict().safeParse(m.params);
    if (!p.success) return rpcError(m.id, -32602, "Invalid tool call");
    try { return json({ jsonrpc: "2.0", id: m.id, result: callPublicTool(p.data.name, p.data.arguments) }); }
    catch (e) { return rpcError(m.id, -32602, e instanceof UnknownToolError ? `Unknown tool: use tools/list` : "Tool call failed"); }
  }
  if (m.method === "prompts/list") {
    if (m.params?.cursor !== undefined) return rpcError(m.id, -32602, "No pagination cursor supported");
    return json({ jsonrpc: "2.0", id: m.id, result: { prompts: listPublicPrompts() } });
  }
  if (m.method === "prompts/get") {
    const p = z.object({ name: z.string().max(100), arguments: z.record(z.string(), z.string()).optional(), _meta: z.record(z.string(), z.unknown()).optional() }).strict().safeParse(m.params);
    if (!p.success) return rpcError(m.id, -32602, "Invalid prompt request");
    const prompt = getPublicPrompt(p.data.name);
    if (!prompt) return rpcError(m.id, -32602, "Prompt not found: use prompts/list");
    return json({ jsonrpc: "2.0", id: m.id, result: prompt });
  }
  return rpcError(m.id, -32601, "Method not found");
}
