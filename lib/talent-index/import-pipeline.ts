/**
 * Repeatable, idempotent Talent Index import pipeline.
 *
 * Raw rows land unchanged in the store, normalized records are matched to
 * canonical entities, uncertain matches go to a review queue, and private
 * contact points are stored separately from public entity data.
 */
import { createHash, randomUUID } from "node:crypto";
import { decideMatch, findCandidates, recordToMatchable, entityToMatchable } from "./matching";
import {
  dedupeStrings,
  normalizeEmail,
  normalizePhone,
  normalizeUrl,
  slugifyRole,
  splitList,
} from "./normalize";
import { hasUsableContactRoute } from "./privacy";
import type {
  ImportReport,
  IncomingRecord,
  MatchCandidate,
  SourceManifest,
  TalentContactPoint,
  TalentEntity,
  TalentEntityType,
  TalentExternalIdentifier,
} from "./types";

export interface TalentStore {
  entities: TalentEntity[];
  identifiers: TalentExternalIdentifier[];
  contactPoints: TalentContactPoint[];
  sourceRecords: {
    sourceName: string;
    sourceRecordId: string;
    contentHash: string;
    raw: Record<string, unknown>;
    canonicalEntityId: string | null;
    matchStatus: string;
  }[];
  matchCandidates: MatchCandidate[];
  auditLog: { action: string; detail: string; at: string }[];
}

export function emptyStore(): TalentStore {
  return {
    entities: [],
    identifiers: [],
    contactPoints: [],
    sourceRecords: [],
    matchCandidates: [],
    auditLog: [],
  };
}

export function contentHash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

const ENTITY_TYPES = new Set([
  "person", "group", "company", "venue", "festival",
  "label", "publisher", "studio", "school", "organization",
]);

function pick(row: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = row[key];
    if (value !== undefined && value !== null && String(value).trim()) {
      return String(value).trim();
    }
  }
  return "";
}

export function normalizeIncomingRow(
  row: Record<string, unknown>,
  manifest: SourceManifest,
  index: number,
): { record: IncomingRecord } | { quarantine: string } {
  const name = pick(row, ["canonical_name", "name", "artist_name", "company", "venue", "title"]);
  if (!name) return { quarantine: "missing_name" };
  const rawType = pick(row, ["entity_type", "type"]).toLowerCase() || "person";
  const entityType = (ENTITY_TYPES.has(rawType) ? rawType : "organization") as TalentEntityType;
  const sourceRecordId =
    pick(row, ["source_record_id", "id", "user_id", "soundcloud_id"]) ||
    `${manifest.name}-${index + 1}`;

  const identifiers: IncomingRecord["identifiers"] = [];
  const idFields: [string, string[]][] = [
    ["musicbrainz", ["musicbrainz_id", "mbid"]],
    ["spotify", ["spotify_id", "spotify_url", "spotify"]],
    ["apple_music", ["apple_music_id", "apple_url"]],
    ["discogs", ["discogs_id", "discogs_url"]],
    ["isni", ["isni"]],
    ["ipi", ["ipi"]],
    ["wikidata", ["wikidata_id"]],
    ["soundcloud", ["soundcloud_url", "soundcloud"]],
    ["instagram", ["instagram_url", "instagram", "instagram_handle"]],
    ["tiktok", ["tiktok_url", "tiktok"]],
    ["youtube", ["youtube_url", "youtube"]],
    ["linkedin", ["linkedin_url", "linkedin"]],
    ["domain", ["website", "website_url", "url", "domain"]],
  ];
  for (const [scheme, keys] of idFields) {
    const value = pick(row, keys);
    if (value) identifiers.push({ scheme, value, url: normalizeUrl(value) ? value : null });
  }

  const contactPoints: IncomingRecord["contactPoints"] = [];
  const email = normalizeEmail(pick(row, ["contact_email", "email", "booking_email"]));
  if (email) {
    contactPoints.push({
      channel: "email",
      value: email,
      visibility: "permissioned",
      lawfulBasis: manifest.contactBasis || null,
      consentStatus: "unknown",
    });
  }
  const phone = normalizePhone(pick(row, ["contact_phone", "phone"]));
  if (phone) {
    contactPoints.push({
      channel: "phone",
      value: phone,
      visibility: "private",
      lawfulBasis: manifest.contactBasis || null,
      consentStatus: "unknown",
    });
  }

  return {
    record: {
      sourceRecordId,
      entityType,
      canonicalName: name,
      aliases: dedupeStrings(splitList(row.aliases ?? row.alias)),
      city: pick(row, ["city", "hq_city"]) || null,
      region: pick(row, ["region", "state", "hq_state_region"]) || null,
      countryCode: (pick(row, ["country_code", "country"]) || "").slice(0, 2).toUpperCase() || null,
      summary: pick(row, ["summary", "description", "bio"]) || null,
      roles: dedupeStrings(
        splitList(row.primary_roles ?? row.roles ?? row.role ?? row.category).map(slugifyRole),
      ),
      genres: dedupeStrings(splitList(row.genres ?? row.genre)),
      skills: dedupeStrings(splitList(row.skills)),
      instruments: dedupeStrings(splitList(row.instruments)),
      languages: dedupeStrings(splitList(row.languages)),
      organizationName: pick(row, ["organization_name", "organization", "company_name"]) || null,
      identifiers,
      contactPoints,
      observedAt: pick(row, ["observed_at", "last_modified", "scraped_date"]) || new Date().toISOString(),
      raw: row,
    },
  };
}

export function completenessScore(entity: TalentEntity): number {
  const checks = [
    Boolean(entity.canonicalName),
    entity.roles.length > 0,
    Boolean(entity.city),
    Boolean(entity.countryCode),
    entity.genres.length > 0 || entity.skills.length > 0,
    Boolean(entity.summary),
    Boolean(entity.organizationName),
    entity.contactRouteExists,
  ];
  return checks.filter(Boolean).length / checks.length;
}

function newPublicId(): string {
  return `art_${randomUUID().replace(/-/g, "").slice(0, 20)}`;
}

export interface ImportOptions {
  mode: ImportReport["mode"];
  fileName?: string | null;
  fileContents?: string | null;
}

/**
 * Import rows into a store. In dry-run mode the store is cloned first, so
 * the caller can inspect the report without persisting canonical changes.
 */
export function importRows(
  store: TalentStore,
  rows: Record<string, unknown>[],
  manifest: SourceManifest,
  options: ImportOptions,
): { store: TalentStore; report: ImportReport } {
  const working: TalentStore =
    options.mode === "dry-run" ? structuredClone(store) : store;
  const report: ImportReport = {
    sourceName: manifest.name,
    fileName: options.fileName ?? null,
    fileSha256: options.fileContents ? contentHash(options.fileContents) : null,
    mode: options.mode,
    rowsRead: rows.length,
    rowsValid: 0,
    rowsQuarantined: 0,
    quarantineReasons: {},
    entitiesCreated: 0,
    entitiesMatched: 0,
    duplicatesSkipped: 0,
    reviewCandidates: 0,
    contactPointsStored: 0,
    idempotentRerun: false,
  };

  const matchables = working.entities.map((entity) =>
    entityToMatchable(
      entity,
      working.identifiers
        .filter((i) => i.entityId === entity.id)
        .map((i) => ({ scheme: i.scheme, normalizedValue: i.normalizedValue })),
      working.contactPoints
        .filter((c) => c.entityId === entity.id && c.normalizedValue)
        .map((c) => c.normalizedValue as string),
    ),
  );

  rows.forEach((row, index) => {
    const normalized = normalizeIncomingRow(row, manifest, index);
    if ("quarantine" in normalized) {
      report.rowsQuarantined += 1;
      report.quarantineReasons[normalized.quarantine] =
        (report.quarantineReasons[normalized.quarantine] ?? 0) + 1;
      return;
    }
    const record = normalized.record;
    report.rowsValid += 1;
    const hash = contentHash(record.raw);
    const already = working.sourceRecords.find(
      (s) =>
        s.sourceName === manifest.name &&
        s.sourceRecordId === record.sourceRecordId &&
        s.contentHash === hash,
    );
    if (already) {
      report.duplicatesSkipped += 1;
      report.idempotentRerun = true;
      return;
    }

    const matchable = recordToMatchable(record);
    const candidates = findCandidates(matchable, matchables);
    const best = candidates[0];
    let entity: TalentEntity | undefined;

    if (best && decideMatch(best.probability) === "auto_merge") {
      entity = working.entities.find((e) => e.id === best.rightId);
      report.entitiesMatched += 1;
    } else {
      entity = {
        id: randomUUID(),
        publicId: newPublicId(),
        entityType: record.entityType,
        canonicalName: record.canonicalName,
        aliases: record.aliases,
        status: "active",
        city: record.city,
        region: record.region,
        countryCode: record.countryCode,
        summary: record.summary,
        roles: record.roles,
        genres: record.genres,
        skills: record.skills,
        instruments: record.instruments,
        languages: record.languages,
        organizationName: record.organizationName,
        availability: null,
        verificationStatus: "unverified",
        confidence: 0.6,
        completenessScore: 0,
        contactabilityScore: 0,
        contactRouteExists: false,
        lastVerifiedAt: null,
        updatedAt: new Date().toISOString(),
        artistListingId: null,
        directoryListingId: null,
        venueId: null,
      };
      working.entities.push(entity);
      report.entitiesCreated += 1;
      const bestReview = candidates.find(
        (candidate) => decideMatch(candidate.probability) === "review",
      );
      for (const candidate of bestReview ? [bestReview] : []) {
        if (decideMatch(candidate.probability) === "review") {
          working.matchCandidates.push({
            ...candidate,
            leftId: entity.id,
            decision: "pending",
          });
          report.reviewCandidates += 1;
        }
      }
    }

    if (!entity) return;
    // Merge public facts without overwriting stronger existing values.
    entity.aliases = dedupeStrings([...entity.aliases, ...record.aliases]);
    entity.roles = dedupeStrings([...entity.roles, ...record.roles]);
    entity.genres = dedupeStrings([...entity.genres, ...record.genres]);
    entity.skills = dedupeStrings([...entity.skills, ...record.skills]);
    entity.instruments = dedupeStrings([...entity.instruments, ...record.instruments]);
    entity.languages = dedupeStrings([...entity.languages, ...record.languages]);
    entity.city = entity.city ?? record.city;
    entity.region = entity.region ?? record.region;
    entity.countryCode = entity.countryCode ?? record.countryCode;
    entity.summary = entity.summary ?? record.summary;
    entity.organizationName = entity.organizationName ?? record.organizationName;
    entity.updatedAt = new Date().toISOString();

    for (const identifier of record.identifiers) {
      const normalizedValue =
        normalizeUrl(identifier.value) ?? identifier.value.trim().toLowerCase();
      const exists = working.identifiers.some(
        (i) =>
          i.entityId === entity.id &&
          i.scheme === identifier.scheme &&
          i.normalizedValue === normalizedValue,
      );
      if (!exists) {
        working.identifiers.push({
          entityId: entity.id,
          scheme: identifier.scheme,
          value: identifier.value,
          normalizedValue,
          url: identifier.url,
          confidence: 0.85,
          verifiedAt: null,
        });
      }
    }

    for (const point of record.contactPoints) {
      const normalizedValue =
        point.channel === "email"
          ? normalizeEmail(point.value)
          : normalizePhone(point.value);
      const exists = working.contactPoints.some(
        (c) => c.entityId === entity.id && c.normalizedValue === normalizedValue,
      );
      if (!exists && normalizedValue) {
        working.contactPoints.push({
          id: randomUUID(),
          entityId: entity.id,
          channel: point.channel,
          value: point.value,
          normalizedValue,
          routeEntityId: null,
          visibility: point.visibility,
          lawfulBasis: point.lawfulBasis,
          consentStatus: point.consentStatus,
          verificationStatus: "unverified",
          sourceId: null,
          verifiedAt: null,
        });
        report.contactPointsStored += 1;
      }
    }

    const points = working.contactPoints.filter((c) => c.entityId === entity.id);
    entity.contactRouteExists = hasUsableContactRoute(points);
    entity.contactabilityScore = entity.contactRouteExists ? 0.7 : 0;
    entity.completenessScore = completenessScore(entity);

    const refreshed = entityToMatchable(
      entity,
      working.identifiers
        .filter((i) => i.entityId === entity.id)
        .map((i) => ({ scheme: i.scheme, normalizedValue: i.normalizedValue })),
      working.contactPoints
        .filter((c) => c.entityId === entity.id && c.normalizedValue)
        .map((c) => c.normalizedValue as string),
    );
    const existingIndex = matchables.findIndex((m) => m.id === entity.id);
    if (existingIndex >= 0) matchables[existingIndex] = refreshed;
    else matchables.push(refreshed);

    working.sourceRecords.push({
      sourceName: manifest.name,
      sourceRecordId: record.sourceRecordId,
      contentHash: hash,
      raw: record.raw,
      canonicalEntityId: entity.id,
      matchStatus: best && decideMatch(best.probability) === "auto_merge" ? "auto_matched" : "matched",
    });
  });

  working.auditLog.push({
    action: "import",
    detail: `${manifest.name}: ${report.rowsValid} valid, ${report.entitiesCreated} created, ${report.entitiesMatched} matched, ${report.reviewCandidates} review`,
    at: new Date().toISOString(),
  });
  return { store: working, report };
}

/** Minimal RFC4180-style CSV parser for import files and fixtures. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [header, ...body] = rows.filter((r) => r.some((c) => c.trim()));
  if (!header) return [];
  return body.map((cells) =>
    Object.fromEntries(header.map((key, i) => [key.trim(), cells[i] ?? ""])),
  );
}
