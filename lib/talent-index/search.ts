/**
 * Talent Index search over public entity projections.
 *
 * This pure implementation powers local tests, the CLI sample, and the API
 * contract. In production the same contract can be served by PostgreSQL
 * trigram/full-text search or Typesense/Meilisearch; PostgreSQL stays the
 * source of truth either way.
 */
import { editDistance, normalizeName } from "./normalize";
import { toPublicEntity } from "./privacy";
import type { PublicTalentEntity, TalentEntity } from "./types";

export interface TalentSearchQuery {
  q?: string;
  entityType?: string;
  role?: string;
  genre?: string;
  skill?: string;
  instrument?: string;
  city?: string;
  region?: string;
  countryCode?: string;
  organization?: string;
  language?: string;
  availability?: string;
  verifiedOnly?: boolean;
  contactRouteOnly?: boolean;
  sort?: "relevance" | "name" | "completeness" | "freshness";
  limit?: number;
  offset?: number;
}

export interface TalentSearchResult {
  results: PublicTalentEntity[];
  total: number;
  facets: Record<string, { value: string; count: number }[]>;
}

function tokenMatches(queryToken: string, target: string): boolean {
  const normalized = normalizeName(target);
  if (normalized.includes(queryToken)) return true;
  return normalized
    .split(" ")
    .some(
      (token) =>
        token.length >= 4 &&
        queryToken.length >= 4 &&
        editDistance(token, queryToken) <= 1,
    );
}

function relevance(entity: TalentEntity, q: string): number {
  const tokens = normalizeName(q).split(" ").filter(Boolean);
  if (tokens.length === 0) return entity.completenessScore;
  const fields = [
    entity.canonicalName,
    ...entity.aliases,
    entity.organizationName ?? "",
    entity.city ?? "",
    ...entity.roles,
    ...entity.genres,
    ...entity.skills,
  ];
  let score = 0;
  for (const token of tokens) {
    if (normalizeName(entity.canonicalName).includes(token)) score += 4;
    else if (entity.aliases.some((a) => normalizeName(a).includes(token))) score += 3;
    else if (fields.some((f) => tokenMatches(token, f))) score += 1.5;
    else return -1;
  }
  if (entity.verificationStatus === "identity_verified") score += 0.5;
  if (entity.verificationStatus === "claimed") score += 0.35;
  if (entity.contactRouteExists) score += 0.2;
  return score + entity.completenessScore * 0.25;
}

function includesNormalized(values: string[], wanted: string): boolean {
  const target = normalizeName(wanted).replace(/\s+/g, "_");
  return values.some(
    (v) => normalizeName(v).replace(/\s+/g, "_") === target,
  );
}

export function searchEntities(
  entities: TalentEntity[],
  query: TalentSearchQuery,
): TalentSearchResult {
  const limit = Math.min(Math.max(query.limit ?? 24, 1), 100);
  const offset = Math.max(query.offset ?? 0, 0);
  const scored: { entity: TalentEntity; score: number }[] = [];

  for (const entity of entities) {
    if (entity.status === "hidden" || entity.status === "merged") continue;
    if (query.entityType && entity.entityType !== query.entityType) continue;
    if (query.role && !includesNormalized(entity.roles, query.role)) continue;
    if (query.genre && !includesNormalized(entity.genres, query.genre)) continue;
    if (query.skill && !includesNormalized(entity.skills, query.skill)) continue;
    if (query.instrument && !includesNormalized(entity.instruments, query.instrument)) continue;
    if (query.language && !includesNormalized(entity.languages, query.language)) continue;
    if (query.city && normalizeName(entity.city ?? "") !== normalizeName(query.city)) continue;
    if (query.region && normalizeName(entity.region ?? "") !== normalizeName(query.region)) continue;
    if (
      query.countryCode &&
      (entity.countryCode ?? "").toUpperCase() !== query.countryCode.toUpperCase()
    ) {
      continue;
    }
    if (
      query.organization &&
      !normalizeName(entity.organizationName ?? "").includes(normalizeName(query.organization))
    ) {
      continue;
    }
    if (
      query.availability &&
      normalizeName(entity.availability ?? "") !== normalizeName(query.availability)
    ) {
      continue;
    }
    if (
      query.verifiedOnly &&
      entity.verificationStatus !== "claimed" &&
      entity.verificationStatus !== "identity_verified" &&
      entity.verificationStatus !== "source_verified"
    ) {
      continue;
    }
    if (query.contactRouteOnly && !entity.contactRouteExists) continue;
    const score = relevance(entity, query.q ?? "");
    if (score < 0) continue;
    scored.push({ entity, score });
  }

  const sort = query.sort ?? "relevance";
  scored.sort((a, b) => {
    if (sort === "name") return a.entity.canonicalName.localeCompare(b.entity.canonicalName);
    if (sort === "completeness") return b.entity.completenessScore - a.entity.completenessScore;
    if (sort === "freshness") return b.entity.updatedAt.localeCompare(a.entity.updatedAt);
    return b.score - a.score || a.entity.canonicalName.localeCompare(b.entity.canonicalName);
  });

  const facetFields: Record<string, (e: TalentEntity) => string[]> = {
    entityType: (e) => [e.entityType],
    role: (e) => e.roles,
    genre: (e) => e.genres,
    city: (e) => (e.city ? [e.city] : []),
    countryCode: (e) => (e.countryCode ? [e.countryCode] : []),
    verificationStatus: (e) => [e.verificationStatus],
  };
  const facets: TalentSearchResult["facets"] = {};
  for (const [name, pick] of Object.entries(facetFields)) {
    const counts = new Map<string, number>();
    for (const { entity } of scored) {
      for (const value of pick(entity)) counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    facets[name] = Array.from(counts.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
      .slice(0, 25);
  }

  return {
    results: scored.slice(offset, offset + limit).map(({ entity }) => toPublicEntity(entity)),
    total: scored.length,
    facets,
  };
}
