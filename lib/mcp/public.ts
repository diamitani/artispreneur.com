/** Public, read-only MCP. Deliberately has no auth, DB, AI or workforce imports. */
import { DESKS, DESK_KINDS, type DeskKind } from "@/lib/desks/config";
import { getSkills } from "@/lib/skills/catalog";
import { z } from "zod";

export const PROTOCOL_VERSIONS = ["2025-03-26", "2025-06-18", "2025-11-25"] as const;
const MAX_BODY_BYTES = 16_384;
const DRAFT_NOTE = "Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; the release-readiness tool computes a self-reported checklist, not a launch approval. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.";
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
    { slug: "all_access", name: "All-Access", price: "$20", price_cents: 2000, billing: "monthly", availability: "available", note: "Billed monthly." },
    { slug: "pro", name: "Pro", price: "$200", price_cents: 20000, billing: "monthly", availability: "available", note: "Billed monthly. Includes everything in All-Access, plus 20x token capacity, priority processing and expanded allowances." },
    { slug: "label", name: "Label", price: "$25", price_cents_per_seat: 2500, billing: "monthly, per seat", availability: "planned", note: "Planned and waitlist only, not available for purchase." },
  ],
} as const;
const desk = z.enum(DESK_KINDS);
const readinessSchema = z.object({
  master: z.enum(["ready", "missing", "unknown"]),
  artwork: z.enum(["ready", "missing", "unknown"]),
  metadata: z.enum(["ready", "missing", "unknown"]),
  rights: z.enum(["ready", "missing", "unknown"]),
  distribution: z.enum(["ready", "missing", "unknown"]),
  promotion: z.enum(["ready", "missing", "unknown"]),
}).strict();
const schemas = {
  get_pricing: z.object({}).strict(),
  check_release_readiness: readinessSchema,
  list_desks: z.object({}).strict(),
  list_skills: z.object({ desk: desk.optional() }).strict(),
  get_skill: z.object({ slug: z.string().min(1).max(100) }).strict(),
  get_desk_prompt: z.object({ desk, starter_index: z.number().int().min(0).max(20) }).strict(),
};
const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
export const PUBLIC_TOOLS = [
  { name: "get_pricing", title: "Artispreneur pricing", description: "Current Artispreneur subscription pricing. Free is $0 forever. All-Access is $20 per month, billed monthly. Pro is $200 per month, billed monthly, and includes everything in All-Access, plus 20x token capacity, priority processing and expanded allowances. Label is planned and waitlist only at $25 per seat per month, billed monthly, and is not available for purchase. See /pricing for current access.", inputSchema: { type: "object", properties: {}, additionalProperties: false } },
  {
    name: "check_release_readiness",
    title: "Check music release readiness",
    description: "Evaluate six artist-supplied release checkpoints using Artispreneur's fixed checklist. Returns missing and unconfirmed steps with next actions. Does not verify rights, contact a distributor, save data or schedule a release. Use unknown rather than infer a status; do not send names, audio, contracts or account credentials.",
    inputSchema: {
      type: "object", additionalProperties: false,
      properties: Object.fromEntries(["master", "artwork", "metadata", "rights", "distribution", "promotion"].map((key) => [key, { type: "string", enum: ["ready", "missing", "unknown"] }])),
      required: ["master", "artwork", "metadata", "rights", "distribution", "promotion"],
    },
    outputSchema: {
      type: "object", additionalProperties: false,
      properties: {
        rubric_version: { type: "string" },
        status: { type: "string", enum: ["checklist_complete", "needs_action", "needs_confirmation"] },
        ready_count: { type: "integer", minimum: 0, maximum: 6 },
        total_count: { type: "integer", const: 6 },
        checks: { type: "array", items: { type: "object", additionalProperties: false, properties: {
          key: { type: "string" }, status: { type: "string", enum: ["ready", "missing", "unknown"] }, next_action: { type: "string" },
        }, required: ["key", "status", "next_action"] } },
        limitations: { type: "string" },
      }, required: ["rubric_version", "status", "ready_count", "total_count", "checks", "limitations"],
    },
  },
  { name: "list_desks", title: "List artist desks", description: "List public artist desks and numbered starter prompts. No account data.", inputSchema: { type: "object", properties: {}, additionalProperties: false } },
  { name: "list_skills", title: "List public artist skills", description: "List the allowlisted public artist skills, optionally by desk. Not workforce role packs.", inputSchema: { type: "object", properties: { desk: { type: "string", enum: [...DESK_KINDS] } }, additionalProperties: false } },
  { name: "get_skill", title: "Get artist skill playbook", description: "Retrieve a public skill's draft-first instructions and guardrails. Does not execute it, spend credits or save anything.", inputSchema: { type: "object", properties: { slug: { type: "string", minLength: 1, maxLength: 100 } }, required: ["slug"], additionalProperties: false } },
  { name: "get_desk_prompt", title: "Get desk starter prompt", description: "Retrieve an artist desk starter by its zero-based index for drafting in this conversation. Does not run the desk.", inputSchema: { type: "object", properties: { desk: { type: "string", enum: [...DESK_KINDS] }, starter_index: { type: "integer", minimum: 0, maximum: 20 } }, required: ["desk", "starter_index"], additionalProperties: false } },
].map((tool) => ({
  ...tool, annotations,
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
export function callPublicTool(name: string, args: unknown) {
  if (!Object.prototype.hasOwnProperty.call(schemas, name)) throw new Error("Unknown tool");
  const parsed = schemas[name as keyof typeof schemas].safeParse(args ?? {});
  if (!parsed.success) throw new Error("Invalid tool arguments");
  if (name === "get_pricing") return toolResult({ currency: PRICING_LADDER.currency, canonical_page: PRICING_LADDER.canonical_page, tiers: PRICING_LADDER.tiers });
  if (name === "check_release_readiness") return toolResult(checkReleaseReadiness(parsed.data));
  if (name === "list_desks") return toolResult({ desks: DESK_KINDS.map((kind) => ({ kind, name: DESKS[kind].name, tagline: DESKS[kind].tagline, starters: DESKS[kind].starters.map((s, index) => ({ index, title: s.title })) })) });
  if (name === "list_skills") {
    const filter = (parsed.data as { desk?: DeskKind }).desk;
    return toolResult({ skills: publicSkills().filter((s) => !filter || s.desk === filter).map((s) => ({ slug: s.slug, name: s.name, desk: s.desk, category: s.category, tagline: s.tagline })) });
  }
  if (name === "get_skill") {
    const s = publicSkills().find((s) => s.slug === (parsed.data as { slug: string }).slug);
    if (!s) return toolResult({ error: "Public skill not found. Use list_skills for supported slugs." }, true);
    return toolResult({ slug: s.slug, name: s.name, desk: s.desk, inputs: s.inputs, deliverables: s.deliverables, steps: s.steps, guardrails: s.guardrails, playbook: s.playbook, starter: s.starter, execution: "instructions_only", outside_app: DRAFT_NOTE });
  }
  const a = parsed.data as { desk: DeskKind; starter_index: number };
  const starter = DESKS[a.desk].starters[a.starter_index];
  if (!starter) return toolResult({ error: "Starter not found. Use list_desks for available indices." }, true);
  return toolResult({ desk: a.desk, ...starter, execution: "instructions_only", outside_app: DRAFT_NOTE });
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
    return json({ jsonrpc: "2.0", id: m.id, result: { protocolVersion, capabilities: { tools: { listChanged: false } }, serverInfo: { name: "artispreneur-public", version: "1.1.0" }, instructions: DRAFT_NOTE } });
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
    catch { return rpcError(m.id, -32602, "Unknown tool or invalid arguments"); }
  }
  return rpcError(m.id, -32601, "Method not found");
}
