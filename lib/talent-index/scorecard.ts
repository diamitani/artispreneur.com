/** Weekly quality scorecard for the Music Talent Index. */
import type { TalentStore } from "./import-pipeline";

export interface TalentScorecard {
  canonicalEntities: number;
  byEntityType: Record<string, number>;
  byCountry: Record<string, number>;
  entitiesWithExternalIdPct: number;
  entitiesWithRolePct: number;
  entitiesWithLocationPct: number;
  entitiesClaimedOrVerifiedPct: number;
  entitiesWithLawfulContactRoutePct: number;
  entitiesRefreshed180dPct: number;
  pendingReviewCandidates: number;
  sourceRecords: number;
  contactPointsStored: number;
}

function pct(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 1000) / 10;
}

export interface TalentScorecardOverrides {
  pendingReviewCandidates?: number;
  sourceRecords?: number;
  contactPointsStored?: number;
}

export function buildScorecard(
  store: TalentStore,
  now = new Date(),
  overrides: TalentScorecardOverrides = {},
): TalentScorecard {
  const entities = store.entities.filter((e) => e.status !== "merged" && e.status !== "hidden");
  const total = entities.length;
  const withIds = new Set(store.identifiers.map((i) => i.entityId));
  const cutoff = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
  const byEntityType: Record<string, number> = {};
  const byCountry: Record<string, number> = {};
  for (const entity of entities) {
    byEntityType[entity.entityType] = (byEntityType[entity.entityType] ?? 0) + 1;
    const country = entity.countryCode ?? "unknown";
    byCountry[country] = (byCountry[country] ?? 0) + 1;
  }
  return {
    canonicalEntities: total,
    byEntityType,
    byCountry,
    entitiesWithExternalIdPct: pct(entities.filter((e) => withIds.has(e.id)).length, total),
    entitiesWithRolePct: pct(entities.filter((e) => e.roles.length > 0).length, total),
    entitiesWithLocationPct: pct(entities.filter((e) => e.city || e.countryCode).length, total),
    entitiesClaimedOrVerifiedPct: pct(
      entities.filter((e) => e.verificationStatus !== "unverified").length,
      total,
    ),
    entitiesWithLawfulContactRoutePct: pct(
      entities.filter((e) => e.contactRouteExists).length,
      total,
    ),
    entitiesRefreshed180dPct: pct(
      entities.filter((e) => new Date(e.updatedAt) >= cutoff).length,
      total,
    ),
    pendingReviewCandidates:
      overrides.pendingReviewCandidates ??
      store.matchCandidates.filter((c) => c.decision === "pending").length,
    sourceRecords: overrides.sourceRecords ?? store.sourceRecords.length,
    contactPointsStored:
      overrides.contactPointsStored ?? store.contactPoints.length,
  };
}
