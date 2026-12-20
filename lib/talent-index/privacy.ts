/**
 * Privacy boundary for the Music Talent Index.
 *
 * Public surfaces get PublicTalentEntity and nothing else. The leak scanner
 * is used by tests and import reporting to prove private values never appear
 * in serialized public output.
 */
import type { PublicTalentEntity, TalentContactPoint, TalentEntity } from "./types";

export function toPublicEntity(entity: TalentEntity): PublicTalentEntity {
  const {
    artistListingId: _artistListingId,
    directoryListingId: _directoryListingId,
    venueId: _venueId,
    ...publicEntity
  } = entity;
  return publicEntity;
}

const PRIVATE_KEYS = new Set([
  "contact_email",
  "contact_phone",
  "contactemail",
  "contactphone",
  "email",
  "phone",
  "raw",
  "source_records",
  "contact_points",
  "normalized_value",
  "normalizedvalue",
  "lawful_basis",
  "consent_status",
]);

/** Recursively collect private-looking keys present in a payload. */
export function findPrivateKeys(payload: unknown, path = "$"): string[] {
  const found: string[] = [];
  if (Array.isArray(payload)) {
    payload.forEach((item, index) => {
      found.push(...findPrivateKeys(item, `${path}[${index}]`));
    });
    return found;
  }
  if (payload && typeof payload === "object") {
    for (const [key, value] of Object.entries(payload as Record<string, unknown>)) {
      if (PRIVATE_KEYS.has(key.toLowerCase())) found.push(`${path}.${key}`);
      found.push(...findPrivateKeys(value, `${path}.${key}`));
    }
  }
  return found;
}

/** True when none of the given private values appear in serialized output. */
export function containsPrivateValues(payload: unknown, privateValues: string[]): boolean {
  const serialized = JSON.stringify(payload) ?? "";
  return privateValues
    .filter((v) => v && v.length >= 4)
    .some((value) => serialized.includes(value));
}

export function assertPublicPayload(payload: unknown, privateValues: string[] = []): void {
  const keys = findPrivateKeys(payload);
  if (keys.length > 0) {
    throw new Error(`Private keys in public payload: ${keys.join(", ")}`);
  }
  if (containsPrivateValues(payload, privateValues)) {
    throw new Error("Private contact value present in public payload");
  }
}

/**
 * A contact route may be used only when it is not opted out, not bounced,
 * and has a recorded lawful basis or consent. Public search may show that a
 * route exists; it may never show the value.
 */
export function isUsableContactRoute(point: TalentContactPoint): boolean {
  if (point.consentStatus === "opted_out" || point.consentStatus === "do_not_contact") {
    return false;
  }
  if (point.verificationStatus === "bounced") return false;
  if (!point.lawfulBasis && point.consentStatus !== "consented") return false;
  return Boolean(point.value || point.routeEntityId);
}

export function hasUsableContactRoute(points: TalentContactPoint[]): boolean {
  return points.some(isUsableContactRoute);
}
