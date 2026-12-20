/**
 * Music Talent Index agent tool layer (REST + MCP-compatible).
 *
 * Pure contract module: tool definitions, argument validation, the public
 * agent projection, similar-entity scoring, stats formatting, and MCP
 * JSON-RPC dispatch against injected dependencies. Server wiring lives in
 * agent-server.ts and reuses the existing search/profile/claim/contact code.
 *
 * Privacy contract: public responses carry public fields plus
 * `contact_route_exists` only. Private contact values (emails, phones, raw
 * source rows) are never accepted as filters, never projected, and never
 * returned. Authenticated contact routing queues a request for review and
 * sends nothing.
 */
import {
  CORRECTION_FIELDS,
  validateCorrection,
  type ClaimEvidence,
} from "./claim-contact";
import { assertPublicPayload } from "./privacy";
import type { TalentSearchQuery } from "./search";
import type { PublicTalentEntity } from "./types";

export class AgentToolError extends Error {
  status: number;
  code: string;
  reasons?: string[];
  constructor(status: number, code: string, message: string, reasons?: string[]) {
    super(message);
    this.status = status;
    this.code = code;
    this.reasons = reasons;
  }
}

const validation = (message: string, reasons?: string[]) =>
  new AgentToolError(422, "validation_failed", message, reasons);

/* ------------------------------ projection ------------------------------ */

/** The only entity shape agent surfaces may return. Allowlist, snake_case. */
export interface AgentTalentEntity {
  entity_id: string;
  name: string;
  entity_type: string;
  aliases: string[];
  status: string;
  city: string | null;
  region: string | null;
  country_code: string | null;
  summary: string | null;
  roles: string[];
  genres: string[];
  skills: string[];
  instruments: string[];
  languages: string[];
  organization_name: string | null;
  availability: string | null;
  verification_status: string;
  confidence: number;
  completeness_score: number;
  contact_route_exists: boolean;
  last_verified_at: string | null;
  updated_at: string;
}

export function toAgentEntity(entity: PublicTalentEntity): AgentTalentEntity {
  // Explicit allowlist: internal ids and any private fields that might be
  // present on the input object cannot leak through a spread.
  const projected: AgentTalentEntity = {
    entity_id: entity.publicId,
    name: entity.canonicalName,
    entity_type: entity.entityType,
    aliases: [...entity.aliases],
    status: entity.status,
    city: entity.city,
    region: entity.region,
    country_code: entity.countryCode,
    summary: entity.summary,
    roles: [...entity.roles],
    genres: [...entity.genres],
    skills: [...entity.skills],
    instruments: [...entity.instruments],
    languages: [...entity.languages],
    organization_name: entity.organizationName,
    availability: entity.availability,
    verification_status: entity.verificationStatus,
    confidence: entity.confidence,
    completeness_score: entity.completenessScore,
    contact_route_exists: entity.contactRouteExists,
    last_verified_at: entity.lastVerifiedAt,
    updated_at: entity.updatedAt,
  };
  assertPublicPayload(projected);
  return projected;
}

/* ----------------------------- arg validation ---------------------------- */

function asRecord(args: unknown): Record<string, unknown> {
  if (args === undefined || args === null) return {};
  if (typeof args !== "object" || Array.isArray(args)) {
    throw validation("Arguments must be an object.");
  }
  return args as Record<string, unknown>;
}

function rejectUnknownKeys(
  record: Record<string, unknown>,
  allowed: readonly string[],
): void {
  const unknown = Object.keys(record).filter((key) => !allowed.includes(key));
  if (unknown.length > 0) {
    throw validation(
      `Unsupported argument(s): ${unknown.join(", ")}. Private contact fields are never available through the agent endpoint.`,
      unknown.map((key) => `unsupported_argument:${key}`),
    );
  }
}

function optionalString(
  record: Record<string, unknown>,
  key: string,
  maxLength = 200,
): string | undefined {
  const value = record[key];
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string") throw validation(`${key} must be a string.`);
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw validation(`${key} must be at most ${maxLength} characters.`);
  }
  return trimmed || undefined;
}

function optionalBoolean(
  record: Record<string, unknown>,
  key: string,
): boolean | undefined {
  const value = record[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "boolean") throw validation(`${key} must be a boolean.`);
  return value;
}

function optionalInteger(
  record: Record<string, unknown>,
  key: string,
  min: number,
  max: number,
): number | undefined {
  const value = record[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    throw validation(`${key} must be an integer between ${min} and ${max}.`);
  }
  return value;
}

const ENTITY_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{2,127}$/;

export function parseEntityId(value: unknown): string {
  if (typeof value !== "string" || !ENTITY_ID_PATTERN.test(value.trim())) {
    throw validation("entity_id is required and must be a Talent Index public ID.");
  }
  return value.trim();
}

export const AGENT_ENTITY_TYPES = [
  "person",
  "group",
  "company",
  "venue",
  "festival",
  "label",
  "publisher",
  "studio",
  "school",
  "organization",
] as const;

export const AGENT_SEARCH_MAX_LIMIT = 50;

export const SEARCH_ARG_KEYS = [
  "q",
  "entity_type",
  "category",
  "role",
  "genre",
  "skill",
  "instrument",
  "city",
  "state",
  "region",
  "country",
  "organization",
  "language",
  "availability",
  "verified_only",
  "contact_route_only",
  "sort",
  "limit",
  "offset",
] as const;

/**
 * Validate agent search arguments into the existing TalentSearchQuery.
 * `state` is an alias for region; `category` maps to entity_type when it
 * names one, otherwise to role (workbook categories such as radio/playlist
 * are roles in the canonical graph). Platform filtering is not supported
 * until public platform identifiers are projected; it fails loudly instead
 * of silently returning unfiltered results.
 */
export function parseSearchArgs(args: unknown): TalentSearchQuery {
  const record = asRecord(args);
  if ("platform" in record) {
    throw validation(
      "platform filtering is not available yet: public platform identifiers are not projected in V1.",
      ["unsupported_filter:platform"],
    );
  }
  rejectUnknownKeys(record, SEARCH_ARG_KEYS);

  const entityTypeRaw = optionalString(record, "entity_type", 40);
  if (
    entityTypeRaw &&
    !(AGENT_ENTITY_TYPES as readonly string[]).includes(entityTypeRaw)
  ) {
    throw validation(
      `entity_type must be one of: ${AGENT_ENTITY_TYPES.join(", ")}.`,
    );
  }
  const category = optionalString(record, "category", 80);
  const role = optionalString(record, "role", 80);
  const sortRaw = optionalString(record, "sort", 20);
  const sorts = ["relevance", "name", "completeness", "freshness"] as const;
  if (sortRaw && !(sorts as readonly string[]).includes(sortRaw)) {
    throw validation(`sort must be one of: ${sorts.join(", ")}.`);
  }
  const country = optionalString(record, "country", 8);

  return {
    q: optionalString(record, "q", 200),
    entityType:
      entityTypeRaw ??
      (category && (AGENT_ENTITY_TYPES as readonly string[]).includes(category)
        ? category
        : undefined),
    role:
      role ??
      (category && !(AGENT_ENTITY_TYPES as readonly string[]).includes(category)
        ? category
        : undefined),
    genre: optionalString(record, "genre", 80),
    skill: optionalString(record, "skill", 80),
    instrument: optionalString(record, "instrument", 80),
    city: optionalString(record, "city", 120),
    region: optionalString(record, "region", 120) ?? optionalString(record, "state", 120),
    countryCode: country?.toUpperCase(),
    organization: optionalString(record, "organization", 200),
    language: optionalString(record, "language", 40),
    availability: optionalString(record, "availability", 80),
    verifiedOnly: optionalBoolean(record, "verified_only"),
    contactRouteOnly: optionalBoolean(record, "contact_route_only"),
    sort: sortRaw as TalentSearchQuery["sort"],
    limit: optionalInteger(record, "limit", 1, AGENT_SEARCH_MAX_LIMIT) ?? 20,
    offset: optionalInteger(record, "offset", 0, 10_000) ?? 0,
  };
}

export interface ContactRouteArgs {
  entityId: string;
  purpose?: string;
  message?: string;
}

export function parseContactRouteArgs(args: unknown): ContactRouteArgs {
  const record = asRecord(args);
  rejectUnknownKeys(record, ["entity_id", "purpose", "message"]);
  const entityId = parseEntityId(record.entity_id);
  const purpose = optionalString(record, "purpose", 200);
  const message = optionalString(record, "message", 4000);
  if ((purpose && !message) || (!purpose && message)) {
    throw validation(
      "purpose and message must be provided together to queue a contact request, or both omitted to only check whether a route exists.",
    );
  }
  if (purpose && purpose.length < 3) throw validation("purpose is too short.");
  if (message && message.length < 20) {
    throw validation("message must be at least 20 characters.");
  }
  return { entityId, purpose, message };
}

export const CLAIM_EVIDENCE_VALUES: readonly ClaimEvidence[] = [
  "matching_email",
  "matching_domain",
  "social_profile",
  "distributor_or_label",
  "manual_review",
];

export interface ClaimArgs {
  entityId: string;
  evidence: ClaimEvidence[];
  message: string;
}

export function parseClaimArgs(args: unknown): ClaimArgs {
  const record = asRecord(args);
  rejectUnknownKeys(record, ["entity_id", "evidence", "message"]);
  const entityId = parseEntityId(record.entity_id);
  const rawEvidence = record.evidence ?? [];
  if (
    !Array.isArray(rawEvidence) ||
    rawEvidence.some(
      (value) =>
        typeof value !== "string" ||
        !(CLAIM_EVIDENCE_VALUES as readonly string[]).includes(value),
    )
  ) {
    throw validation(
      `evidence must be an array containing only: ${CLAIM_EVIDENCE_VALUES.join(", ")}.`,
    );
  }
  return {
    entityId,
    evidence: Array.from(new Set(rawEvidence as ClaimEvidence[])),
    message: optionalString(record, "message", 2000) ?? "",
  };
}

const EMAIL_LIKE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE_LIKE = /(?:\+?\d[\s().-]*){9,}\d/;

export interface CorrectionArgs {
  entityId: string;
  field: string;
  value: unknown;
}

export function parseCorrectionArgs(args: unknown): CorrectionArgs {
  const record = asRecord(args);
  rejectUnknownKeys(record, ["entity_id", "field", "value"]);
  const entityId = parseEntityId(record.entity_id);
  const field = optionalString(record, "field", 60) ?? "";
  const problem = validateCorrection(field, record.value);
  if (problem) {
    throw validation(
      problem === "unsupported_correction_field"
        ? `field must be one of: ${CORRECTION_FIELDS.join(", ")}. Private contact fields cannot be corrected through the agent endpoint.`
        : problem,
      [problem],
    );
  }
  // Corrections target public fields. Refuse values that embed private
  // contact details so a correction can never publish an email or phone.
  const serialized =
    typeof record.value === "string" ? record.value : JSON.stringify(record.value);
  if (serialized && (EMAIL_LIKE.test(serialized) || PHONE_LIKE.test(serialized))) {
    throw validation(
      "Correction values must not contain email addresses or phone numbers.",
      ["private_value_not_allowed"],
    );
  }
  return { entityId, field, value: record.value };
}

/* ------------------------------ similar --------------------------------- */

export interface SimilarTalentResult {
  entity: AgentTalentEntity;
  similarity_score: number;
  reasons: string[];
}

function overlap(a: string[], b: string[]): string[] {
  const set = new Set(b.map((value) => value.toLowerCase()));
  return a.filter((value) => set.has(value.toLowerCase()));
}

/**
 * Deterministic similarity over public fields only: shared roles, genres,
 * skills, instruments, geography, organization, and entity type. Name
 * similarity is deliberately not a signal.
 */
export function scoreSimilarTalent(
  target: PublicTalentEntity,
  candidates: PublicTalentEntity[],
  limit = 10,
): SimilarTalentResult[] {
  const cappedLimit = Math.min(Math.max(limit, 1), 50);
  const scored: SimilarTalentResult[] = [];
  for (const candidate of candidates) {
    if (candidate.publicId === target.publicId) continue;
    if (candidate.status === "hidden" || candidate.status === "merged") continue;
    let score = 0;
    const reasons: string[] = [];
    if (candidate.entityType === target.entityType) {
      score += 2;
      reasons.push(`same_entity_type:${candidate.entityType}`);
    }
    for (const role of overlap(target.roles, candidate.roles)) {
      score += 3;
      reasons.push(`shared_role:${role}`);
    }
    for (const genre of overlap(target.genres, candidate.genres)) {
      score += 2;
      reasons.push(`shared_genre:${genre}`);
    }
    for (const skill of overlap(target.skills, candidate.skills)) {
      score += 1;
      reasons.push(`shared_skill:${skill}`);
    }
    for (const instrument of overlap(target.instruments, candidate.instruments)) {
      score += 1;
      reasons.push(`shared_instrument:${instrument}`);
    }
    if (target.city && candidate.city === target.city) {
      score += 2;
      reasons.push(`same_city:${candidate.city}`);
    } else if (target.region && candidate.region === target.region) {
      score += 1;
      reasons.push(`same_region:${candidate.region}`);
    }
    if (target.countryCode && candidate.countryCode === target.countryCode) {
      score += 0.5;
      reasons.push(`same_country:${candidate.countryCode}`);
    }
    if (
      target.organizationName &&
      candidate.organizationName === target.organizationName
    ) {
      score += 2;
      reasons.push("same_organization");
    }
    if (score <= 0) continue;
    scored.push({
      entity: toAgentEntity(candidate),
      similarity_score: Math.round(score * 100) / 100,
      reasons,
    });
  }
  scored.sort(
    (a, b) =>
      b.similarity_score - a.similarity_score ||
      b.entity.completeness_score - a.entity.completeness_score ||
      a.entity.name.localeCompare(b.entity.name),
  );
  return scored.slice(0, cappedLimit);
}

/* -------------------------------- stats ---------------------------------- */

export interface IndexStatsCounts {
  totalEntities: number;
  byEntityType: Record<string, number>;
  contactRouteExists: number;
  verified: number;
  claimed: number;
  latestEntityUpdateAt: string | null;
}

export function buildIndexStats(counts: IndexStatsCounts, generatedAt: string) {
  const stats = {
    total_entities: counts.totalEntities,
    by_entity_type: counts.byEntityType,
    contact_route_exists: counts.contactRouteExists,
    verified_entities: counts.verified,
    claimed_entities: counts.claimed,
    latest_entity_update_at: counts.latestEntityUpdateAt,
    generated_at: generatedAt,
    note: "Public canonical entities under deterministic entity-resolution rules (hidden and merged entities excluded). Counts are aggregate only and do not claim verified unique people or organizations. Private contact values are never exposed.",
  };
  assertPublicPayload(stats);
  return stats;
}

/* ---------------------------- tool definitions --------------------------- */

const str = { type: "string" } as const;
const bool = { type: "boolean" } as const;
const int = (minimum: number, maximum: number) =>
  ({ type: "integer", minimum, maximum }) as const;
const obj = (
  properties: Record<string, unknown>,
  required: string[] = [],
) => ({
  type: "object",
  additionalProperties: false,
  properties,
  required,
});
const entityIdProp = {
  type: "string",
  description: "Talent Index public entity ID from search_talent results.",
} as const;

export const TALENT_AGENT_TOOL_NAMES = [
  "search_talent",
  "get_talent_entity",
  "find_similar_talent",
  "find_contact_route",
  "claim_talent_entity",
  "submit_correction",
  "get_index_stats",
] as const;
export type TalentAgentToolName = (typeof TALENT_AGENT_TOOL_NAMES)[number];

/** Tools that require a signed-in Artispreneur user. */
export const AUTH_REQUIRED_TOOLS: ReadonlySet<string> = new Set([
  "find_contact_route",
  "claim_talent_entity",
  "submit_correction",
]);

const readOnly = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;
const queuedWrite = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: false,
} as const;

export const TALENT_AGENT_TOOLS = [
  {
    name: "search_talent",
    title: "Search the Music Talent Index",
    description:
      "Search canonical music artists and industry entities by name, role, category, genre, skill, instrument, city, state/region, country, organization, language, availability, verification, and contact-route availability. Returns public fields plus contact_route_exists only; private emails and phones are never returned.",
    inputSchema: obj({
      q: { ...str, maxLength: 200 },
      entity_type: { type: "string", enum: [...AGENT_ENTITY_TYPES] },
      category: { ...str, maxLength: 80 },
      role: { ...str, maxLength: 80 },
      genre: { ...str, maxLength: 80 },
      skill: { ...str, maxLength: 80 },
      instrument: { ...str, maxLength: 80 },
      city: { ...str, maxLength: 120 },
      state: { ...str, maxLength: 120 },
      region: { ...str, maxLength: 120 },
      country: { ...str, maxLength: 8 },
      organization: { ...str, maxLength: 200 },
      language: { ...str, maxLength: 40 },
      availability: { ...str, maxLength: 80 },
      verified_only: bool,
      contact_route_only: bool,
      sort: { type: "string", enum: ["relevance", "name", "completeness", "freshness"] },
      limit: int(1, AGENT_SEARCH_MAX_LIMIT),
      offset: int(0, 10_000),
    }),
    annotations: readOnly,
  },
  {
    name: "get_talent_entity",
    title: "Get a Talent Index entity",
    description:
      "Return one public Talent Index entity profile by public entity ID. Public fields plus contact_route_exists only.",
    inputSchema: obj({ entity_id: entityIdProp }, ["entity_id"]),
    annotations: readOnly,
  },
  {
    name: "find_similar_talent",
    title: "Find similar talent",
    description:
      "Return comparable artists or organizations based on shared public roles, genres, skills, instruments, geography, organization, and entity type, with the reasons for each match.",
    inputSchema: obj(
      { entity_id: entityIdProp, limit: int(1, 50) },
      ["entity_id"],
    ),
    annotations: readOnly,
  },
  {
    name: "find_contact_route",
    title: "Find a contact route",
    description:
      "Signed-in only. Reports whether a lawful contact route exists for an entity without exposing any private value. When purpose and message are provided together, queues a contact request for review; nothing is sent and no private value is returned.",
    inputSchema: obj(
      {
        entity_id: entityIdProp,
        purpose: { ...str, maxLength: 200 },
        message: { ...str, maxLength: 4000 },
      },
      ["entity_id"],
    ),
    annotations: queuedWrite,
  },
  {
    name: "claim_talent_entity",
    title: "Claim a Talent Index entity",
    description:
      "Signed-in only. Start a claim for an entity the signed-in user represents. Creates a pending review request (or delegates to the existing artist claim flow); nothing is published or sent.",
    inputSchema: obj(
      {
        entity_id: entityIdProp,
        evidence: {
          type: "array",
          items: { type: "string", enum: [...CLAIM_EVIDENCE_VALUES] },
        },
        message: { ...str, maxLength: 2000 },
      },
      ["entity_id"],
    ),
    annotations: queuedWrite,
  },
  {
    name: "submit_correction",
    title: "Submit a correction",
    description:
      "Signed-in only. Submit a structured correction to a public field for review. Private contact fields cannot be corrected here and values must not contain emails or phone numbers. Nothing is published until reviewed.",
    inputSchema: obj(
      {
        entity_id: entityIdProp,
        field: { type: "string", enum: [...CORRECTION_FIELDS] },
        value: {},
      },
      ["entity_id", "field", "value"],
    ),
    annotations: queuedWrite,
  },
  {
    name: "get_index_stats",
    title: "Get Talent Index stats",
    description:
      "Return public aggregate counts and freshness for the Music Talent Index. Aggregate only; no private contact counts or values.",
    inputSchema: obj({}),
    annotations: readOnly,
  },
] as const;

/* ------------------------------ execution -------------------------------- */

export interface AgentUser {
  id: string;
  email?: string;
}

export interface QueuedRequestResult {
  request_id: string | null;
  status: string;
  decision?: string;
  note: string;
}

/**
 * Dependencies injected by agent-server.ts (real data access) or by tests
 * (fakes). Search/get/similar/stats read public projections only. Contact,
 * claim, and correction delegate to the existing queued-review flows.
 */
export interface TalentAgentDeps {
  search(query: TalentSearchQuery): Promise<{
    results: PublicTalentEntity[];
    total: number;
    facets: Record<string, { value: string; count: number }[]>;
  }>;
  getEntity(entityId: string): Promise<PublicTalentEntity | null>;
  similar(
    target: PublicTalentEntity,
    limit: number,
  ): Promise<SimilarTalentResult[]>;
  stats(): Promise<ReturnType<typeof buildIndexStats>>;
  queueContactRequest(
    user: AgentUser,
    args: Required<ContactRouteArgs>,
  ): Promise<QueuedRequestResult>;
  submitClaim(user: AgentUser, args: ClaimArgs): Promise<QueuedRequestResult>;
  submitCorrection(
    user: AgentUser,
    args: CorrectionArgs,
  ): Promise<QueuedRequestResult>;
}

function requireUser(user: AgentUser | null, tool: string): AgentUser {
  if (!user) {
    throw new AgentToolError(
      401,
      "authentication_required",
      `Sign in to Artispreneur to use ${tool}.`,
    );
  }
  return user;
}

async function requireEntity(
  deps: TalentAgentDeps,
  entityId: string,
): Promise<PublicTalentEntity> {
  const entity = await deps.getEntity(entityId);
  if (!entity) {
    throw new AgentToolError(404, "entity_not_found", "Talent Index entity not found.");
  }
  return entity;
}

export async function executeTalentAgentTool(
  name: string,
  args: unknown,
  user: AgentUser | null,
  deps: TalentAgentDeps,
): Promise<Record<string, unknown>> {
  if (!(TALENT_AGENT_TOOL_NAMES as readonly string[]).includes(name)) {
    throw new AgentToolError(404, "unknown_tool", `Unknown tool: ${name}`);
  }
  const tool = name as TalentAgentToolName;

  switch (tool) {
    case "search_talent": {
      const query = parseSearchArgs(args);
      const result = await deps.search(query);
      const payload = {
        results: result.results.map(toAgentEntity),
        total: result.total,
        limit: query.limit,
        offset: query.offset,
        facets: result.facets,
      };
      assertPublicPayload(payload);
      return payload;
    }
    case "get_talent_entity": {
      const record = asRecord(args);
      rejectUnknownKeys(record, ["entity_id"]);
      const entity = await requireEntity(deps, parseEntityId(record.entity_id));
      return { entity: toAgentEntity(entity) };
    }
    case "find_similar_talent": {
      const record = asRecord(args);
      rejectUnknownKeys(record, ["entity_id", "limit"]);
      const entity = await requireEntity(deps, parseEntityId(record.entity_id));
      const limit = optionalInteger(record, "limit", 1, 50) ?? 10;
      const similar = await deps.similar(entity, limit);
      const payload = { entity_id: entity.publicId, similar };
      assertPublicPayload(payload);
      return payload;
    }
    case "find_contact_route": {
      const signedIn = requireUser(user, tool);
      const parsed = parseContactRouteArgs(args);
      const entity = await requireEntity(deps, parsed.entityId);
      if (!parsed.purpose || !parsed.message) {
        return {
          entity_id: entity.publicId,
          contact_route_exists: entity.contactRouteExists,
          status: entity.contactRouteExists ? "route_available" : "no_route",
          note: "Route existence only. Provide purpose and message together to queue a contact request for review; nothing is sent and no private value is returned.",
        };
      }
      const queued = await deps.queueContactRequest(signedIn, {
        entityId: parsed.entityId,
        purpose: parsed.purpose,
        message: parsed.message,
      });
      return {
        entity_id: entity.publicId,
        contact_route_exists: entity.contactRouteExists,
        ...queued,
      };
    }
    case "claim_talent_entity": {
      const signedIn = requireUser(user, tool);
      const parsed = parseClaimArgs(args);
      await requireEntity(deps, parsed.entityId);
      const queued = await deps.submitClaim(signedIn, parsed);
      return { entity_id: parsed.entityId, ...queued };
    }
    case "submit_correction": {
      const signedIn = requireUser(user, tool);
      const parsed = parseCorrectionArgs(args);
      await requireEntity(deps, parsed.entityId);
      const queued = await deps.submitCorrection(signedIn, parsed);
      return { entity_id: parsed.entityId, field: parsed.field, ...queued };
    }
    case "get_index_stats": {
      rejectUnknownKeys(asRecord(args), []);
      return { stats: await deps.stats() };
    }
  }
}

/* ---------------------------- MCP dispatch ------------------------------- */

export interface McpMessage {
  jsonrpc: "2.0";
  id?: string | number;
  method: string;
  params?: Record<string, unknown>;
}

export const AGENT_MCP_SERVER_INFO = {
  name: "artispreneur-music-talent-index",
  title: "Artispreneur Music Talent Index",
  version: "0.1.0",
} as const;

export const AGENT_MCP_INSTRUCTIONS =
  "Search canonical music artists and industry entities. Public tools return public fields plus contact_route_exists only; private emails and phones are never returned. find_contact_route, claim_talent_entity, and submit_correction require a signed-in Artispreneur user and only queue requests for review: nothing is sent or published. Counts are canonical entities under deterministic rules, not verified unique people.";

/**
 * Transport-agnostic MCP JSON-RPC dispatch. Returns the JSON-RPC response
 * object, or null for notifications. The HTTP route wraps this with the
 * existing MCP transport guards (origin, rate limit, body bounds).
 */
export async function handleTalentAgentMcpMessage(
  message: McpMessage,
  options: {
    protocolVersions: readonly string[];
    execute: (name: string, args: unknown) => Promise<Record<string, unknown>>;
  },
): Promise<Record<string, unknown> | null> {
  const { id, method, params } = message;
  const result = (value: unknown) => ({ jsonrpc: "2.0", id: id ?? null, result: value });
  const error = (code: number, text: string) => ({
    jsonrpc: "2.0",
    id: id ?? null,
    error: { code, message: text },
  });

  if (method.startsWith("notifications/")) return null;

  switch (method) {
    case "initialize": {
      const requested = params?.protocolVersion;
      const protocolVersion =
        typeof requested === "string" &&
        options.protocolVersions.includes(requested)
          ? requested
          : options.protocolVersions[options.protocolVersions.length - 1];
      return result({
        protocolVersion,
        capabilities: { tools: { listChanged: false } },
        serverInfo: AGENT_MCP_SERVER_INFO,
        instructions: AGENT_MCP_INSTRUCTIONS,
      });
    }
    case "ping":
      return result({});
    case "tools/list":
      return result({ tools: TALENT_AGENT_TOOLS });
    case "tools/call": {
      const name = params?.name;
      if (typeof name !== "string" || !name) {
        return error(-32602, "tools/call requires a tool name.");
      }
      try {
        const structured = await options.execute(name, params?.arguments ?? {});
        return result({
          content: [{ type: "text", text: JSON.stringify(structured) }],
          structuredContent: structured,
          isError: false,
        });
      } catch (err) {
        if (err instanceof AgentToolError) {
          return result({
            content: [{ type: "text", text: err.message }],
            isError: true,
            _meta: {
              "talent-index/error": {
                status: err.status,
                code: err.code,
                ...(err.reasons ? { reasons: err.reasons } : {}),
              },
            },
          });
        }
        // TalentIndexUnavailable (server module) carries status 503 and a
        // safe, user-facing message; surface it instead of a generic 502.
        const maybeUnavailable = err as { status?: unknown; message?: unknown };
        if (maybeUnavailable?.status === 503 && typeof maybeUnavailable.message === "string") {
          return result({
            content: [{ type: "text", text: maybeUnavailable.message }],
            isError: true,
            _meta: {
              "talent-index/error": { status: 503, code: "talent_index_unavailable" },
            },
          });
        }
        return result({
          content: [{ type: "text", text: "Talent Index tool call failed." }],
          isError: true,
          _meta: { "talent-index/error": { status: 502, code: "tool_failed" } },
        });
      }
    }
    default:
      return error(-32601, `Method not found: ${method}`);
  }
}
