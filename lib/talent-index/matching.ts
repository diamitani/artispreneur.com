/**
 * Entity resolution for the Music Talent Index.
 *
 * Deterministic keys first, probabilistic scoring second. Name alone never
 * merges: same-name artists are common, and a false merge is worse than a
 * duplicate. Thresholds are documented constants so audits can reproduce
 * every decision.
 */
import {
  domainOf,
  nameSimilarity,
  normalizeEmail,
  normalizeName,
  normalizePhone,
  normalizeUrl,
} from "./normalize";
import type { IncomingRecord, MatchCandidate, TalentEntity } from "./types";

export const AUTO_MERGE_THRESHOLD = 0.97;
export const REVIEW_THRESHOLD = 0.72;

export interface MatchableEntity {
  id: string;
  canonicalName: string;
  aliases: string[];
  city: string | null;
  countryCode: string | null;
  organizationName: string | null;
  identifiers: { scheme: string; normalizedValue: string }[];
  contactKeys: string[]; // normalized email/phone values, compared in-process only
}

export function entityToMatchable(
  entity: TalentEntity,
  identifiers: { scheme: string; normalizedValue: string }[],
  contactKeys: string[],
): MatchableEntity {
  return {
    id: entity.id,
    canonicalName: entity.canonicalName,
    aliases: entity.aliases,
    city: entity.city,
    countryCode: entity.countryCode,
    organizationName: entity.organizationName,
    identifiers,
    contactKeys,
  };
}

export function recordToMatchable(record: IncomingRecord): MatchableEntity {
  const contactKeys: string[] = [];
  for (const cp of record.contactPoints) {
    const normalized =
      cp.channel === "email" ? normalizeEmail(cp.value) : normalizePhone(cp.value);
    if (normalized) contactKeys.push(normalized);
  }
  return {
    id: record.sourceRecordId,
    canonicalName: record.canonicalName,
    aliases: record.aliases,
    city: record.city,
    countryCode: record.countryCode,
    organizationName: record.organizationName,
    identifiers: record.identifiers.map((i) => ({
      scheme: i.scheme,
      normalizedValue:
        i.scheme === "domain"
          ? (domainOf(i.value) ?? i.value.toLowerCase())
          : (normalizeUrl(i.value) ?? i.value.trim().toLowerCase()),
    })),
    contactKeys,
  };
}

const STRONG_ID_SCHEMES = new Set([
  "musicbrainz",
  "spotify",
  "apple_music",
  "discogs",
  "isni",
  "ipi",
  "wikidata",
  "soundcloud",
]);

export function scoreMatch(
  left: MatchableEntity,
  right: MatchableEntity,
): { probability: number; reasons: string[] } {
  const reasons: string[] = [];
  const nameSim = Math.max(
    nameSimilarity(left.canonicalName, right.canonicalName),
    ...left.aliases.map((a) => nameSimilarity(a, right.canonicalName)),
    ...right.aliases.map((a) => nameSimilarity(left.canonicalName, a)),
    0,
  );

  const rightIds = new Map(
    right.identifiers.map((i) => [`${i.scheme}:${i.normalizedValue}`, i]),
  );
  for (const id of left.identifiers) {
    if (rightIds.has(`${id.scheme}:${id.normalizedValue}`)) {
      if (STRONG_ID_SCHEMES.has(id.scheme)) {
        reasons.push(`exact_${id.scheme}_id`);
        return { probability: 0.995, reasons };
      }
      reasons.push(`exact_${id.scheme}_url`);
      if (nameSim >= 0.6) return { probability: 0.985, reasons };
      return { probability: 0.9, reasons };
    }
  }

  const sharedContact = left.contactKeys.some((k) => right.contactKeys.includes(k));
  if (sharedContact && nameSim >= 0.75) {
    reasons.push("exact_contact_plus_compatible_name");
    return { probability: 0.98, reasons };
  }
  if (sharedContact) {
    reasons.push("exact_contact_name_mismatch");
    return { probability: 0.8, reasons };
  }

  const leftDomain = left.identifiers.find((i) => i.scheme === "domain")?.normalizedValue;
  const rightDomain = right.identifiers.find((i) => i.scheme === "domain")?.normalizedValue;
  let score = nameSim * 0.62;
  if (nameSim >= 0.9) reasons.push("very_similar_name");
  else if (nameSim >= 0.75) reasons.push("similar_name");

  if (leftDomain && rightDomain && leftDomain === rightDomain) {
    score += 0.18;
    reasons.push("same_domain");
  }
  if (
    left.organizationName &&
    right.organizationName &&
    normalizeName(left.organizationName) === normalizeName(right.organizationName)
  ) {
    score += 0.1;
    reasons.push("same_organization");
  }
  if (left.city && right.city && normalizeName(left.city) === normalizeName(right.city)) {
    score += 0.06;
    reasons.push("same_city");
  }
  if (left.countryCode && right.countryCode) {
    if (left.countryCode === right.countryCode) score += 0.02;
    else score -= 0.08;
  }
  const leftNumbers = normalizeName(left.canonicalName).match(/\d+/g) ?? [];
  const rightNumbers = normalizeName(right.canonicalName).match(/\d+/g) ?? [];
  if (
    leftNumbers.length > 0 &&
    rightNumbers.length > 0 &&
    leftNumbers.join(",") !== rightNumbers.join(",")
  ) {
    reasons.push("different_numeric_name_tokens");
    score = Math.min(score, 0.6);
  }
  // Name alone can never reach the review band, let alone auto-merge.
  if (reasons.length === 1 && reasons[0].includes("name")) {
    score = Math.min(score, 0.62);
  }
  return { probability: Math.max(0, Math.min(0.99, score)), reasons };
}

export type MatchDecision = "auto_merge" | "review" | "separate";

export function decideMatch(probability: number): MatchDecision {
  if (probability >= AUTO_MERGE_THRESHOLD) return "auto_merge";
  if (probability >= REVIEW_THRESHOLD) return "review";
  return "separate";
}

/** Blocking key so candidate generation stays near-linear at scale. */
export function blockingKeys(entity: MatchableEntity): string[] {
  const keys = new Set<string>();
  const name = normalizeName(entity.canonicalName);
  const first = name.split(" ")[0];
  if (first) keys.add(`name:${first.slice(0, 4)}`);
  for (const id of entity.identifiers) keys.add(`id:${id.scheme}:${id.normalizedValue}`);
  for (const key of entity.contactKeys) keys.add(`contact:${key}`);
  if (entity.city) keys.add(`city:${normalizeName(entity.city)}:${first?.slice(0, 3) ?? ""}`);
  return Array.from(keys);
}

export function findCandidates(
  incoming: MatchableEntity,
  existing: MatchableEntity[],
): MatchCandidate[] {
  const incomingBlocks = new Set(blockingKeys(incoming));
  const candidates: MatchCandidate[] = [];
  for (const other of existing) {
    if (other.id === incoming.id) continue;
    const sharesBlock = blockingKeys(other).some((k) => incomingBlocks.has(k));
    if (!sharesBlock) continue;
    const { probability, reasons } = scoreMatch(incoming, other);
    if (probability >= REVIEW_THRESHOLD) {
      candidates.push({
        leftId: incoming.id,
        rightId: other.id,
        probability,
        reasons,
        decision: "pending",
      });
    }
  }
  return candidates.sort((a, b) => b.probability - a.probability);
}
