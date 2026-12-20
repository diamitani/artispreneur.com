/**
 * Server wiring for the Music Talent Index agent endpoint.
 *
 * Reuses the existing Talent Index data access (search/profile over the
 * public view) and delegates contact/claim/correction writes to the existing
 * route handlers, so rate limits, audit-log inserts, artist-claim delegation,
 * and queued-not-sent semantics stay identical across surfaces. No parallel
 * database, no second claim/contact implementation.
 */
import "server-only";
import { POST as postClaim } from "@/app/api/talent-index/claim/route";
import { POST as postContact } from "@/app/api/talent-index/contact/route";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  AgentToolError,
  AGENT_ENTITY_TYPES,
  buildIndexStats,
  scoreSimilarTalent,
  type QueuedRequestResult,
  type TalentAgentDeps,
} from "./agent-tools";
import {
  getTalentProfile,
  searchTalentIndex,
  TalentIndexUnavailable,
} from "./server";
import type { PublicTalentEntity } from "./types";

/** Candidate pool cap per similar-talent probe search (V1 guardrail). */
const SIMILAR_POOL_LIMIT = 100;

async function findSimilar(
  target: PublicTalentEntity,
  limit: number,
) {
  // Probe the public projection along the target's strongest public signals,
  // then score the merged pool deterministically. Each probe reuses the
  // existing search contract; a dedicated search index is the scale path.
  const probes = [
    searchTalentIndex({
      entityType: target.entityType,
      sort: "completeness",
      limit: SIMILAR_POOL_LIMIT,
    }),
    ...(target.roles[0]
      ? [
          searchTalentIndex({
            role: target.roles[0],
            sort: "completeness",
            limit: SIMILAR_POOL_LIMIT,
          }),
        ]
      : []),
    ...(target.genres[0]
      ? [
          searchTalentIndex({
            genre: target.genres[0],
            sort: "completeness",
            limit: SIMILAR_POOL_LIMIT,
          }),
        ]
      : []),
    ...(target.city
      ? [
          searchTalentIndex({
            city: target.city,
            sort: "completeness",
            limit: SIMILAR_POOL_LIMIT,
          }),
        ]
      : []),
  ];
  const pools = await Promise.all(probes);
  const byPublicId = new Map<string, PublicTalentEntity>();
  for (const pool of pools) {
    for (const entity of pool.results) byPublicId.set(entity.publicId, entity);
  }
  return scoreSimilarTalent(target, Array.from(byPublicId.values()), limit);
}

async function indexStats() {
  if (!isSupabaseConfigured()) throw new TalentIndexUnavailable();
  const sb = createServiceClient();
  // Aggregate counts over the public view only. Private tables (contact
  // points, source records) are not read for public stats.
  const count = async (apply?: (qb: any) => any): Promise<number> => {
    let qb = sb
      .from("talent_entities_public")
      .select("public_id", { count: "exact", head: true });
    if (apply) qb = apply(qb);
    const { count: total, error } = await qb;
    if (error) {
      if (/talent_entities_public|does not exist|schema cache/i.test(error.message)) {
        throw new TalentIndexUnavailable();
      }
      throw error;
    }
    return total ?? 0;
  };

  const [total, contactRoute, verified, claimed, latest, ...byTypeCounts] =
    await Promise.all([
      count(),
      count((qb) => qb.eq("contact_route_exists", true)),
      count((qb) =>
        qb.in("verification_status", [
          "source_verified",
          "claimed",
          "identity_verified",
        ]),
      ),
      count((qb) => qb.eq("verification_status", "claimed")),
      sb
        .from("talent_entities_public")
        .select("updated_at")
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      ...AGENT_ENTITY_TYPES.map((entityType) =>
        count((qb) => qb.eq("entity_type", entityType)),
      ),
    ]);
  if (latest.error) {
    if (/talent_entities_public|does not exist|schema cache/i.test(latest.error.message)) {
      throw new TalentIndexUnavailable();
    }
    throw latest.error;
  }

  const byEntityType: Record<string, number> = {};
  AGENT_ENTITY_TYPES.forEach((entityType, index) => {
    byEntityType[entityType] = byTypeCounts[index];
  });
  return buildIndexStats(
    {
      totalEntities: total,
      byEntityType,
      contactRouteExists: contactRoute,
      verified,
      claimed,
      latestEntityUpdateAt: latest.data?.updated_at ?? null,
    },
    new Date().toISOString(),
  );
}

interface DelegatedBody {
  request?: { id?: string; status?: string; slug?: string };
  decision?: string;
  note?: string;
  error?: string;
  reasons?: string[];
}

/**
 * Delegate a write to an existing Talent Index route handler. Auth, rate
 * limiting, evaluation, queueing, and audit logging all happen inside that
 * handler under the caller's request context. Only the queued status is
 * surfaced back; decision reasons (which can reference private-route
 * matching) are deliberately not echoed to agent callers.
 */
async function delegateWrite(
  handler: (req: Request) => Promise<Response>,
  path: string,
  body: Record<string, unknown>,
): Promise<QueuedRequestResult> {
  const response = await handler(
    new Request(`https://artispreneur.com${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
  const payload = (await response.json().catch(() => ({}))) as DelegatedBody;
  if (!response.ok) {
    throw new AgentToolError(
      response.status,
      response.status === 401
        ? "authentication_required"
        : response.status === 429
          ? "rate_limited"
          : response.status === 503
            ? "talent_index_unavailable"
            : "request_not_accepted",
      payload.error ?? "The request was not accepted.",
      payload.reasons,
    );
  }
  return {
    request_id: payload.request?.id ?? null,
    status: payload.request?.status ?? payload.decision ?? "pending",
    ...(payload.decision ? { decision: payload.decision } : {}),
    note: payload.note ?? "Queued for review. Nothing has been sent or published.",
  };
}

export const talentAgentDeps: TalentAgentDeps = {
  search: (query) => searchTalentIndex(query),
  getEntity: (entityId) => getTalentProfile(entityId),
  similar: findSimilar,
  stats: indexStats,
  queueContactRequest: (_user, args) =>
    delegateWrite(postContact, "/api/talent-index/contact", {
      publicId: args.entityId,
      purpose: args.purpose,
      message: args.message,
    }),
  submitClaim: (_user, args) =>
    delegateWrite(postClaim, "/api/talent-index/claim", {
      publicId: args.entityId,
      evidence: args.evidence,
      message: args.message,
    }),
  submitCorrection: (_user, args) =>
    delegateWrite(postClaim, "/api/talent-index/claim", {
      publicId: args.entityId,
      correction: { field: args.field, value: args.value },
    }),
};
