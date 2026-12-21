/**
 * Server-only Talent Index data access.
 *
 * Public reads use talent_entities_public. Private tables are read only for
 * claim/contact evaluation and admin review, always through service_role,
 * and private values are never returned to callers.
 */
import "server-only";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { searchEntities, type TalentSearchQuery, type TalentSearchResult } from "./search";
import type { PublicTalentEntity, TalentContactPoint, TalentEntity } from "./types";

export class TalentIndexUnavailable extends Error {
  status = 503;
  constructor(message = "Music Talent Index is not connected yet. The migration must be applied by Patrick before live data appears.") {
    super(message);
  }
}

function db() {
  if (!isSupabaseConfigured()) throw new TalentIndexUnavailable();
  return createServiceClient();
}

interface PublicRow {
  id: string;
  public_id: string;
  entity_type: TalentEntity["entityType"];
  canonical_name: string;
  status: TalentEntity["status"];
  city: string | null;
  region: string | null;
  country_code: string | null;
  summary: string | null;
  organization_name: string | null;
  availability: string | null;
  verification_status: TalentEntity["verificationStatus"];
  confidence: number;
  completeness_score: number;
  contactability_score: number;
  last_verified_at: string | null;
  updated_at: string;
  aliases: string[] | null;
  roles: string[] | null;
  genres: string[] | null;
  skills: string[] | null;
  instruments: string[] | null;
  languages: string[] | null;
  contact_route_exists: boolean;
  image_url?: string | null;
  public_links?: { scheme: string; url: string }[] | null;
  followers?: number | null;
}

function rowToEntity(row: PublicRow): TalentEntity {
  return {
    id: row.id,
    publicId: row.public_id,
    entityType: row.entity_type,
    canonicalName: row.canonical_name,
    aliases: row.aliases ?? [],
    status: row.status,
    city: row.city,
    region: row.region,
    countryCode: row.country_code,
    summary: row.summary,
    roles: row.roles ?? [],
    genres: row.genres ?? [],
    skills: row.skills ?? [],
    instruments: row.instruments ?? [],
    languages: row.languages ?? [],
    organizationName: row.organization_name,
    availability: row.availability,
    verificationStatus: row.verification_status,
    confidence: Number(row.confidence),
    completenessScore: Number(row.completeness_score),
    contactabilityScore: Number(row.contactability_score),
    contactRouteExists: Boolean(row.contact_route_exists),
    imageUrl: row.image_url ?? null,
    publicLinks: row.public_links ?? [],
    followers: row.followers == null ? null : Number(row.followers),
    lastVerifiedAt: row.last_verified_at,
    updatedAt: row.updated_at,
    artistListingId: null,
    directoryListingId: null,
    venueId: null,
  };
}

const PUBLIC_COLUMNS =
  "id,public_id,entity_type,canonical_name,status,city,region,country_code,summary,organization_name,availability,verification_status,confidence,completeness_score,contactability_score,last_verified_at,updated_at,aliases,roles,genres,skills,instruments,languages,contact_route_exists";
/** Migration 065 columns; reads fall back to PUBLIC_COLUMNS until it applies. */
const PUBLIC_COLUMNS_EXTENDED = `${PUBLIC_COLUMNS},image_url,public_links,followers`;

const PUBLIC_PAGE_SIZE = 1000;
const PUBLIC_SEARCH_SCAN_LIMIT = 100_000;

function throwIfUnavailable(error: { message: string } | null): void {
  if (!error) return;
  if (/talent_|does not exist|schema cache/i.test(error.message)) {
    throw new TalentIndexUnavailable();
  }
  throw error;
}

async function fetchPublicEntities(
  query: TalentSearchQuery = {},
): Promise<TalentEntity[]> {
  const sb = db();
  const applyFilters = (qb: any) => {
    let next = qb;
    if (query.entityType) next = next.eq("entity_type", query.entityType);
    if (query.city) next = next.ilike("city", query.city);
    if (query.region) next = next.ilike("region", query.region);
    if (query.countryCode) {
      next = next.eq("country_code", query.countryCode.toUpperCase());
    }
    if (query.contactRouteOnly) next = next.eq("contact_route_exists", true);
    if (query.verifiedOnly) {
      next = next.in("verification_status", [
        "source_verified",
        "claimed",
        "identity_verified",
      ]);
    }
    return next;
  };

  const countResult = await applyFilters(
    sb.from("talent_entities_public").select("public_id", {
      count: "exact",
      head: true,
    }),
  );
  throwIfUnavailable(countResult.error);
  const total = Math.min(countResult.count ?? 0, PUBLIC_SEARCH_SCAN_LIMIT);
  const starts: number[] = [];
  for (let start = 0; start < total; start += PUBLIC_PAGE_SIZE) {
    starts.push(start);
  }
  const pages = await Promise.all(
    starts.map(async (start) => {
      const run = (columns: string) =>
        applyFilters(sb.from("talent_entities_public").select(columns))
          .order("public_id", { ascending: true })
          .range(start, Math.min(start + PUBLIC_PAGE_SIZE, total) - 1);
      let { data, error } = await run(PUBLIC_COLUMNS_EXTENDED);
      if (error && /image_url|public_links|followers|column/i.test(error.message)) {
        ({ data, error } = await run(PUBLIC_COLUMNS));
      }
      throwIfUnavailable(error);
      return (data as PublicRow[]).map(rowToEntity);
    }),
  );
  return pages.flat();
}

export async function searchTalentIndex(
  query: TalentSearchQuery,
): Promise<TalentSearchResult> {
  // Fetch the public projection in pages, then apply the pure search rules.
  // This keeps alias, role, genre, skill, and typo matching consistent with
  // local tests instead of narrowing first on canonical_name alone. The scan
  // cap is a V1 guardrail; a dedicated search index is the scale path.
  const entities = await fetchPublicEntities(query);
  return searchEntities(entities, query);
}

export async function getTalentProfile(
  publicId: string,
): Promise<PublicTalentEntity | null> {
  const sb = db();
  let { data, error } = await sb
    .from("talent_entities_public")
    .select(PUBLIC_COLUMNS_EXTENDED)
    .eq("public_id", publicId)
    .maybeSingle();
  if (error && /image_url|public_links|followers|column/i.test(error.message)) {
    ({ data, error } = await sb
      .from("talent_entities_public")
      .select(PUBLIC_COLUMNS)
      .eq("public_id", publicId)
      .maybeSingle());
  }
  if (error) {
    if (/talent_entities_public|does not exist|schema cache/i.test(error.message)) {
      throw new TalentIndexUnavailable();
    }
    throw error;
  }
  if (!data) return null;
  const entity = rowToEntity(data as PublicRow);
  const { artistListingId: _a, directoryListingId: _d, venueId: _v, ...pub } = entity;
  return pub;
}

export async function getEntityForClaimOrContact(publicId: string): Promise<{
  entity: TalentEntity;
  contactPoints: TalentContactPoint[];
} | null> {
  const sb = db();
  const { data: row, error } = await sb
    .from("talent_entities")
    .select("*")
    .eq("public_id", publicId)
    .maybeSingle();
  if (error) {
    if (/talent_entities|does not exist|schema cache/i.test(error.message)) {
      throw new TalentIndexUnavailable();
    }
    throw error;
  }
  if (!row) return null;
  const { data: points } = await sb
    .from("talent_contact_points")
    .select("*")
    .eq("entity_id", row.id);
  const entity: TalentEntity = {
    id: row.id,
    publicId: row.public_id,
    entityType: row.entity_type,
    canonicalName: row.canonical_name,
    aliases: [],
    status: row.status,
    city: row.city,
    region: row.region,
    countryCode: row.country_code,
    summary: row.summary,
    roles: [],
    genres: [],
    skills: [],
    instruments: [],
    languages: [],
    organizationName: row.organization_name,
    availability: row.availability,
    verificationStatus: row.verification_status,
    confidence: Number(row.confidence),
    completenessScore: Number(row.completeness_score),
    contactabilityScore: Number(row.contactability_score),
    contactRouteExists: false,
    lastVerifiedAt: row.last_verified_at,
    updatedAt: row.updated_at,
    artistListingId: row.artist_listing_id,
    directoryListingId: row.directory_listing_id,
    venueId: row.venue_id,
  };
  const contactPoints: TalentContactPoint[] = (points ?? []).map((p: any) => ({
    id: p.id,
    entityId: p.entity_id,
    channel: p.channel,
    value: p.value,
    normalizedValue: p.normalized_value,
    routeEntityId: p.route_entity_id,
    visibility: p.visibility,
    lawfulBasis: p.lawful_basis,
    consentStatus: p.consent_status,
    verificationStatus: p.verification_status,
    sourceId: p.source_id,
    verifiedAt: p.verified_at,
  }));
  return { entity, contactPoints };
}

export async function createClaimRequest(input: {
  entityId: string;
  userId: string;
  claimantEmail: string | null;
  evidence: string[];
  message: string | null;
  decision: string;
  reasons: string[];
}): Promise<{ id: string; status: string }> {
  const sb = db();
  const status = input.decision === "auto_approve" ? "pending" : "pending";
  const { data, error } = await sb
    .from("talent_claim_requests")
    .insert({
      entity_id: input.entityId,
      user_id: input.userId,
      claimant_email: input.claimantEmail,
      evidence: input.evidence,
      message: input.message,
      status,
      decision_reasons: input.reasons,
    })
    .select("id,status")
    .single();
  if (error) throw error;
  await sb.from("talent_audit_log").insert({
    actor: input.userId,
    action: "claim_request_created",
    entity_id: input.entityId,
    detail: { decision: input.decision, reasons: input.reasons },
  });
  return data;
}

export async function createCorrectionRequest(input: {
  entityId: string;
  userId: string;
  fieldName: string;
  proposedValue: unknown;
}): Promise<{ id: string; status: string }> {
  const sb = db();
  const { data, error } = await sb
    .from("talent_correction_requests")
    .insert({
      entity_id: input.entityId,
      user_id: input.userId,
      field_name: input.fieldName,
      proposed_value: input.proposedValue,
      status: "pending",
    })
    .select("id,status")
    .single();
  if (error) throw error;
  await sb.from("talent_audit_log").insert({
    actor: input.userId,
    action: "correction_request_created",
    entity_id: input.entityId,
    detail: { fieldName: input.fieldName },
  });
  return data;
}

export async function getArtistListingSlugForEntity(
  artistListingId: string,
): Promise<string | null> {
  const sb = db();
  const { data, error } = await sb
    .from("artist_listings")
    .select("slug")
    .eq("id", artistListingId)
    .maybeSingle();
  if (error) throw error;
  return data?.slug ?? null;
}

export async function markEntityClaimed(input: {
  entityId: string;
  userId: string;
}): Promise<void> {
  const sb = db();
  const { error } = await sb
    .from("talent_entities")
    .update({
      claimed_by_user_id: input.userId,
      verification_status: "claimed",
      last_verified_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.entityId);
  if (error) throw error;
  await sb.from("talent_audit_log").insert({
    actor: input.userId,
    action: "entity_claimed_via_artist_listing",
    entity_id: input.entityId,
    detail: {},
  });
}

export async function createContactRequest(input: {
  entityId: string;
  senderUserId: string;
  purpose: string;
  message: string;
  reasons: string[];
}): Promise<{ id: string; status: string }> {
  const sb = db();
  const { data, error } = await sb
    .from("talent_contact_requests")
    .insert({
      entity_id: input.entityId,
      sender_user_id: input.senderUserId,
      purpose: input.purpose,
      message: input.message,
      status: "queued_not_sent",
      decision_reasons: input.reasons,
    })
    .select("id,status")
    .single();
  if (error) throw error;
  await sb.from("talent_audit_log").insert({
    actor: input.senderUserId,
    action: "contact_request_queued_not_sent",
    entity_id: input.entityId,
    detail: { purpose: input.purpose },
  });
  return data;
}

export async function recentContactCounts(senderUserId: string, entityId: string) {
  const sb = db();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const [sender, entity] = await Promise.all([
    sb
      .from("talent_contact_requests")
      .select("id", { count: "exact", head: true })
      .eq("sender_user_id", senderUserId)
      .gte("created_at", since),
    sb
      .from("talent_contact_requests")
      .select("id", { count: "exact", head: true })
      .eq("entity_id", entityId)
      .gte("created_at", since),
  ]);
  return {
    fromSender: sender.count ?? 0,
    toEntity: entity.count ?? 0,
  };
}

async function countRows(
  table: string,
  apply?: (qb: any) => any,
): Promise<number> {
  const sb = db();
  let qb = sb.from(table).select("id", { count: "exact", head: true });
  if (apply) qb = apply(qb);
  const { count, error } = await qb;
  throwIfUnavailable(error);
  return count ?? 0;
}

async function fetchExternalIdentifierEntityIds(): Promise<string[]> {
  const sb = db();
  const total = Math.min(
    await countRows("talent_external_identifiers"),
    PUBLIC_SEARCH_SCAN_LIMIT,
  );
  const starts: number[] = [];
  for (let start = 0; start < total; start += PUBLIC_PAGE_SIZE) {
    starts.push(start);
  }
  const pages = await Promise.all(
    starts.map(async (start) => {
      const { data, error } = await sb
        .from("talent_external_identifiers")
        .select("entity_id")
        .order("entity_id", { ascending: true })
        .range(start, Math.min(start + PUBLIC_PAGE_SIZE, total) - 1);
      throwIfUnavailable(error);
      return (data ?? []).map((row: { entity_id: string }) => row.entity_id);
    }),
  );
  return pages.flat();
}

export async function adminReviewQueue() {
  const sb = db();
  const [
    candidates,
    claims,
    corrections,
    contacts,
    publicEntities,
    pendingReviewCandidates,
    pendingClaimRequests,
    pendingCorrectionRequests,
    queuedContactRequests,
    sourceRecords,
    contactPoints,
    externalIdentifierEntityIds,
  ] = await Promise.all([
    sb.from("talent_match_candidates").select("*").eq("decision", "pending").limit(100),
    sb.from("talent_claim_requests").select("id,entity_id,user_id,status,evidence,decision_reasons,created_at").eq("status", "pending").limit(100),
    sb.from("talent_correction_requests").select("id,entity_id,user_id,field_name,status,created_at").eq("status", "pending").limit(100),
    sb.from("talent_contact_requests").select("id,entity_id,sender_user_id,purpose,status,created_at").eq("status", "queued_not_sent").limit(100),
    fetchPublicEntities(),
    countRows("talent_match_candidates", (qb) => qb.eq("decision", "pending")),
    countRows("talent_claim_requests", (qb) => qb.eq("status", "pending")),
    countRows("talent_correction_requests", (qb) => qb.eq("status", "pending")),
    countRows("talent_contact_requests", (qb) =>
      qb.eq("status", "queued_not_sent"),
    ),
    countRows("talent_source_records"),
    countRows("talent_contact_points"),
    fetchExternalIdentifierEntityIds(),
  ]);
  for (const result of [candidates, claims, corrections, contacts]) {
    throwIfUnavailable(result.error);
  }
  return {
    matchCandidates: candidates.data ?? [],
    claimRequests: claims.data ?? [],
    correctionRequests: corrections.data ?? [],
    contactRequests: contacts.data ?? [],
    publicEntities,
    counts: {
      pendingReviewCandidates,
      pendingClaimRequests,
      pendingCorrectionRequests,
      queuedContactRequests,
      sourceRecords,
      contactPoints,
    },
    externalIdentifierEntityIds,
  };
}

export async function decideMatchCandidate(input: {
  candidateId: string;
  decision: "merge" | "separate" | "needs_info";
  decidedBy: string;
}) {
  const sb = db();
  const { data: candidate, error } = await sb
    .from("talent_match_candidates")
    .select("*")
    .eq("id", input.candidateId)
    .maybeSingle();
  if (error) throw error;
  if (!candidate) return null;

  const { data, error: updateError } = await sb
    .from("talent_match_candidates")
    .update({
      decision: input.decision,
      decided_by: input.decidedBy,
      decided_at: new Date().toISOString(),
    })
    .eq("id", input.candidateId)
    .select("*")
    .single();
  if (updateError) throw updateError;

  if (input.decision === "merge" && candidate.left_entity_id && candidate.right_entity_id) {
    await sb.from("talent_entity_merges").insert({
      surviving_entity_id: candidate.right_entity_id,
      merged_entity_id: candidate.left_entity_id,
      reason: "admin_review_merge",
      match_probability: candidate.match_probability,
      decided_by: input.decidedBy,
    });
    await sb
      .from("talent_entities")
      .update({ status: "merged", merged_into_entity_id: candidate.right_entity_id })
      .eq("id", candidate.left_entity_id);
  }
  await sb.from("talent_audit_log").insert({
    actor: input.decidedBy,
    action: `match_candidate_${input.decision}`,
    entity_id: candidate.right_entity_id,
    detail: { candidateId: input.candidateId },
  });
  return data;
}

/** Artist-role slice for the artist directory, paginated. */
export async function searchArtistDirectory(query: {
  q?: string;
  genre?: string;
  city?: string;
  page?: number;
  pageSize?: number;
}): Promise<TalentSearchResult & { page: number; pageSize: number }> {
  const pageSize = Math.min(Math.max(query.pageSize ?? 48, 1), 100);
  const page = Math.max(query.page ?? 1, 1);
  const result = await searchTalentIndex({
    q: query.q,
    genre: query.genre,
    city: query.city,
    role: "artist",
    sort: query.q ? "relevance" : "name",
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  return { ...result, page, pageSize };
}

/** Every public Talent Index artist entity, for the unified /artists directory. */
export async function listArtistEntities(): Promise<PublicTalentEntity[]> {
  const entities = await fetchPublicEntities({});
  return entities
    .filter(
      (e) =>
        e.status !== "hidden" &&
        e.status !== "merged" &&
        e.roles.some((r) => r.toLowerCase() === "artist"),
    )
    .map((e) => {
      const { artistListingId: _a, directoryListingId: _d, venueId: _v, ...pub } = e;
      return pub;
    });
}
