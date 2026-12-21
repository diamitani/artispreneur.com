/**
 * Master-workbook import plan for the Music Talent Index.
 *
 * Turns the canonical workbook sheets (Entities, Contact_Points,
 * Source_Records, Review_Queue, plus Artists/Industry id sets for
 * reconciliation) into deterministic database payloads for the migration
 * 063 talent_* tables. Pure: no I/O, no logging, and quarantine/report
 * output is aggregate counts only. Private contact values exist only inside
 * contact-point payloads destined for the private table; they are never
 * copied into entity, source-record, candidate, or report structures.
 *
 * Identity rules:
 *   - The workbook APX- entity_id becomes talent_entities.public_id
 *     verbatim, so reruns upsert the same canonical entity.
 *   - Contact points, match candidates, entity roles, and field claims get
 *     a SHA-256 import_key (migration 064) so reruns cannot duplicate them.
 *   - Source records are keyed by a composite source_record_id plus a
 *     content hash, matching the 063 unique constraint.
 *
 * Privacy rules:
 *   - Entities.emails_private / phones_private are never read here; the
 *     Contact_Points sheet is the only contact source. Callers should drop
 *     those columns while parsing.
 *   - Bio text is not imported at all (rights review outstanding).
 *     Description, artist type, followers, and raw genre are preserved as
 *     private field claims, never as the public summary.
 *   - An entity whose name itself looks like an email address is imported
 *     with status 'hidden' so the public view cannot leak it.
 *   - lawful_basis is null unless the caller supplies a documented contact
 *     basis. Without it the 063 public view reports
 *     contact_route_exists = false even when a private route is stored.
 *     That is deliberate: the workbook records no legal basis and mostly
 *     non-marketing status, so the importer must not invent one.
 */
import { createHash } from "node:crypto";
import {
  normalizeEmail,
  normalizeHandle,
  normalizeName,
  normalizePhone,
  normalizeUrl,
} from "./normalize";
import type { TalentEntityType } from "./types";

export type WorkbookRow = Record<string, unknown>;

export interface WorkbookSheets {
  entities: WorkbookRow[];
  contactPoints: WorkbookRow[];
  sourceRecords: WorkbookRow[];
  reviewQueue: WorkbookRow[];
  /** APX ids from the Artists sheet, reconciliation only. */
  artistEntityIds: string[];
  /** APX ids from the Industry sheet, reconciliation only. */
  industryEntityIds: string[];
  /** Scorecard metric -> value, reconciliation only. */
  scorecard: Record<string, number>;
}

export interface WorkbookImportOptions {
  fileName: string;
  fileSha256: string;
  /** Documented terms for storing this workbook's data. Required. */
  licenseOrTerms: string;
  /**
   * Documented basis for using stored contact routes, or null when none is
   * recorded. Null keeps every contact_route_exists false in the public
   * view; contact requests stay queued-only either way.
   */
  contactBasis: string | null;
}

export interface SourcePayload {
  name: string;
  source_type: "import";
  license_or_terms: string;
  contact_basis: string | null;
  notes: string;
}

export interface EntityPayload {
  public_id: string;
  entity_type: TalentEntityType;
  canonical_name: string;
  sort_name: string;
  status: "active" | "hidden";
  city: string | null;
  region: string | null;
  country_code: string | null;
  summary: null;
  organization_name: null;
  availability: null;
  verification_status: "unverified";
  confidence: number;
  completeness_score: number;
  contactability_score: number;
  /** Direct image URL from source fields only; requires migration 065. */
  image_url: string | null;
  image_source: string | null;
}

export interface MetricPayload {
  entity_public_id: string;
  platform: string;
  metric: string;
  value: number;
  source_name: string | null;
}

export interface RolePayload {
  entity_public_id: string;
  role_slug: string;
  role_name: string;
  role_category: string;
  is_primary: boolean;
  source_name: string | null;
  import_key: string;
}

export interface TermPayload {
  entity_public_id: string;
  taxonomy: "genre";
  slug: string;
  name: string;
  source_name: string | null;
}

export interface IdentifierPayload {
  entity_public_id: string;
  scheme: string;
  value: string;
  normalized_value: string;
  url: string | null;
  source_name: string | null;
}

export interface ContactPointPayload {
  entity_public_id: string;
  channel: "email" | "phone";
  /** Private. Destination is talent_contact_points only. Never log. */
  value: string;
  normalized_value: string;
  visibility: "private";
  lawful_basis: string | null;
  consent_status: "unknown";
  verification_status: "unverified";
  source_name: string | null;
  import_key: string;
}

export interface FieldClaimPayload {
  entity_public_id: string;
  field_name: string;
  value: string;
  source_name: string | null;
  import_key: string;
}

export interface SourceRecordPayload {
  entity_public_id: string;
  source_name: string;
  source_record_id: string;
  content_hash: string;
  raw: Record<string, unknown>;
  normalized: Record<string, unknown>;
  match_status: "matched";
}

export interface MatchCandidatePayload {
  left_public_id: string;
  right_public_id: string;
  match_probability: number;
  match_reasons: unknown[];
  decision: "pending" | "merge" | "separate" | "needs_info";
  import_key: string;
}

export interface WorkbookImportPlan {
  sources: SourcePayload[];
  entities: EntityPayload[];
  roles: RolePayload[];
  terms: TermPayload[];
  identifiers: IdentifierPayload[];
  contactPoints: ContactPointPayload[];
  fieldClaims: FieldClaimPayload[];
  metrics: MetricPayload[];
  sourceRecords: SourceRecordPayload[];
  matchCandidates: MatchCandidatePayload[];
  report: WorkbookImportReport;
}

export interface WorkbookImportReport {
  fileName: string;
  fileSha256: string;
  contactBasisRecorded: boolean;
  rowsRead: {
    entities: number;
    contactPoints: number;
    sourceRecords: number;
    reviewQueue: number;
  };
  planned: {
    sources: number;
    entities: number;
    artistEntities: number;
    industryEntities: number;
    entitiesInBothSheets: number;
    hiddenEntities: number;
    roles: number;
    genreTerms: number;
    identifiers: number;
    contactPoints: number;
    emailContactPoints: number;
    phoneContactPoints: number;
    entitiesWithContactPoint: number;
    fieldClaims: number;
    metrics: number;
    entitiesWithImageUrl: number;
    artistEntitiesWithPublicLink: number;
    sourceRecords: number;
    matchCandidates: number;
  };
  /** Aggregate quarantine/dedupe/exclusion counts. Never row values. */
  quarantine: Record<string, number>;
  /** Scorecard metric -> {expected, actual, match}. */
  reconciliation: Record<
    string,
    { expected: number; actual: number; match: boolean }
  >;
}

const EMAIL_LIKE = /[^@\s]+@[^@\s]+\.[^@\s]+/;

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value) ?? "null";
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries
    .map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`)
    .join(",")}}`;
}

function text(row: WorkbookRow, key: string): string {
  const value = row[key];
  if (value === undefined || value === null) return "";
  return String(value).trim();
}

function splitSemicolon(value: string): string[] {
  return value
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);
}

/** Workbook category -> role. Categories are preserved, not reinterpreted
 * as job titles: a Radio entity is an outlet/station, not necessarily a
 * radio programmer. */
const CATEGORY_ROLES: Record<
  string,
  { slug: string; name: string; category: string }
> = {
  Artist: { slug: "artist", name: "Artist", category: "creative" },
  Radio: { slug: "radio", name: "Radio", category: "industry_category" },
  Venues: { slug: "venue", name: "Venue", category: "live" },
  "Music Blogs": {
    slug: "music_blog",
    name: "Music Blog",
    category: "industry_category",
  },
  Playlists: {
    slug: "playlist",
    name: "Playlist",
    category: "industry_category",
  },
  Newspapers: {
    slug: "newspaper",
    name: "Newspaper",
    category: "industry_category",
  },
  Magazines: {
    slug: "magazine",
    name: "Magazine",
    category: "industry_category",
  },
  Podcasts: { slug: "podcast", name: "Podcast", category: "industry_category" },
  Reviewers: {
    slug: "reviewer",
    name: "Reviewer",
    category: "industry_category",
  },
  Press: { slug: "press", name: "Press", category: "industry_category" },
};

/** Curated genre vocabulary. Workbook genre text is messy (thousands of
 * distinct strings, some junk); only recognized terms become taxonomy
 * terms. The raw string is preserved as a private field claim. */
const GENRE_TERMS: Record<string, { slug: string; name: string }> = {
  indie: { slug: "indie", name: "Indie" },
  alternative: { slug: "alternative", name: "Alternative" },
  alt: { slug: "alternative", name: "Alternative" },
  "hip hop": { slug: "hip-hop", name: "Hip-hop" },
  "hip-hop": { slug: "hip-hop", name: "Hip-hop" },
  rap: { slug: "hip-hop", name: "Hip-hop" },
  "r&b": { slug: "rnb", name: "R&B" },
  rnb: { slug: "rnb", name: "R&B" },
  edm: { slug: "electronic", name: "Electronic" },
  electronic: { slug: "electronic", name: "Electronic" },
  dance: { slug: "electronic", name: "Electronic" },
  metal: { slug: "metal", name: "Metal" },
  pop: { slug: "pop", name: "Pop" },
  country: { slug: "country", name: "Country" },
  christian: { slug: "christian", name: "Christian" },
  gospel: { slug: "gospel", name: "Gospel" },
  jazz: { slug: "jazz", name: "Jazz" },
  instrumental: { slug: "instrumental", name: "Instrumental" },
  folk: { slug: "folk", name: "Folk" },
  rock: { slug: "rock", name: "Rock" },
  classical: { slug: "classical", name: "Classical" },
  latin: { slug: "latin", name: "Latin" },
  afrobeats: { slug: "afrobeats", name: "Afrobeats" },
  soul: { slug: "soul", name: "Soul" },
  blues: { slug: "blues", name: "Blues" },
  punk: { slug: "punk", name: "Punk" },
  reggae: { slug: "reggae", name: "Reggae" },
  americana: { slug: "americana", name: "Americana" },
  "singer-songwriter": {
    slug: "singer-songwriter",
    name: "Singer-Songwriter",
  },
};

const IDENTIFIER_FIELDS: { field: string; scheme: string }[] = [
  { field: "website_urls", scheme: "website" },
  { field: "soundcloud_urls", scheme: "soundcloud" },
  { field: "instagram_urls", scheme: "instagram" },
  { field: "spotify_urls", scheme: "spotify" },
  { field: "youtube_urls", scheme: "youtube" },
  { field: "facebook_urls", scheme: "facebook" },
];

/** Workbook match-confidence labels -> numeric confidence. Documented
 * scoring convention; the label itself stays recoverable from source-record
 * match reasons. Unknown labels default to 0.5 and are counted. */
function confidenceFor(label: string): number | null {
  const normalized = label.toLowerCase();
  if (normalized.startsWith("high")) return 0.95;
  if (normalized.startsWith("medium")) return 0.85;
  if (normalized.startsWith("single")) return 0.6;
  const numeric = Number(label);
  if (label && Number.isFinite(numeric)) {
    return Math.min(1, Math.max(0, numeric));
  }
  return null;
}

function entityTypeFor(
  categories: string[],
  artistType: string,
): TalentEntityType {
  const isArtist = categories.includes("Artist");
  if (!isArtist && categories.includes("Venues")) return "venue";
  if (isArtist) {
    return /\b(band|group|duo|trio|quartet|collective|ensemble)\b/i.test(
      artistType,
    )
      ? "group"
      : "person";
  }
  return "organization";
}

export function buildWorkbookImportPlan(
  sheets: WorkbookSheets,
  options: WorkbookImportOptions,
): WorkbookImportPlan {
  if (!options.licenseOrTerms.trim()) {
    throw new Error(
      "Refusing workbook import without documented license/terms.",
    );
  }
  const quarantine: Record<string, number> = {};
  const bump = (reason: string) => {
    quarantine[reason] = (quarantine[reason] ?? 0) + 1;
  };

  const entities: EntityPayload[] = [];
  const roles: RolePayload[] = [];
  const terms: TermPayload[] = [];
  const identifiers: IdentifierPayload[] = [];
  const fieldClaims: FieldClaimPayload[] = [];
  const metrics: MetricPayload[] = [];
  let entitiesWithImageUrl = 0;
  let artistEntitiesWithPublicLink = 0;
  const entityIds = new Set<string>();
  const entitySourceName = new Map<string, string | null>();
  const sourceNames = new Set<string>();
  let hiddenEntities = 0;

  for (const row of sheets.entities) {
    const publicId = text(row, "entity_id");
    const name = text(row, "name");
    if (!publicId) {
      bump("entity_missing_id");
      continue;
    }
    if (!name) {
      bump("entity_missing_name");
      continue;
    }
    if (entityIds.has(publicId)) {
      bump("entity_duplicate_id");
      continue;
    }
    entityIds.add(publicId);

    const categories = splitSemicolon(text(row, "categories"));
    const artistType = text(row, "artist_type");
    const datasets = splitSemicolon(text(row, "source_datasets"));
    const sourceName = datasets[0] ?? null;
    if (sourceName) sourceNames.add(sourceName);
    entitySourceName.set(publicId, sourceName);

    const nameIsEmailLike = EMAIL_LIKE.test(name);
    if (nameIsEmailLike) {
      bump("entity_name_email_like_hidden");
      hiddenEntities += 1;
    }
    const cityRaw = text(row, "city");
    const city = cityRaw && !EMAIL_LIKE.test(cityRaw) ? cityRaw : null;
    if (cityRaw && !city) bump("entity_city_email_like_dropped");
    const region = text(row, "state") || null;
    const country = text(row, "country");
    const countryCode = /^[A-Za-z]{2}$/.test(country)
      ? country.toUpperCase()
      : null;
    if (country && !countryCode) bump("entity_country_not_code_dropped");

    const confidenceLabel = text(row, "match_confidence");
    const confidence = confidenceFor(confidenceLabel);
    if (confidence === null) bump("entity_confidence_label_unknown");

    const completenessChecks = [
      true,
      categories.length > 0,
      Boolean(city),
      Boolean(region),
      Boolean(text(row, "genre")),
      IDENTIFIER_FIELDS.some(({ field }) => text(row, field)),
      Number(row["email_count"] ?? 0) > 0 || Number(row["phone_count"] ?? 0) > 0,
    ];

    const imageUrl = (() => {
      for (const { field } of IDENTIFIER_FIELDS) {
        for (const token of text(row, field).split(/[;\s]+/)) {
          const v = token.trim().replace(/[),.]+$/, "");
          if (/^https?:\/\/[^\s]+\.(?:jpg|jpeg|png|webp|gif)(?:\?[^\s]*)?$/i.test(v)) return v;
        }
      }
      return null;
    })();
    if (imageUrl) entitiesWithImageUrl += 1;
    if (categories.includes("Artist") && IDENTIFIER_FIELDS.some(({ field }) => text(row, field))) {
      artistEntitiesWithPublicLink += 1;
    }
    const followersValue = Number(String(row["followers"] ?? "").replace(/[^0-9.]/g, ""));
    if (Number.isFinite(followersValue) && followersValue > 0) {
      metrics.push({
        entity_public_id: publicId,
        platform: text(row, "platform_source") || "source",
        metric: "followers",
        value: followersValue,
        source_name: sourceName,
      });
    }
    entities.push({
      public_id: publicId,
      entity_type: entityTypeFor(categories, artistType),
      canonical_name: name,
      sort_name: normalizeName(name),
      status: nameIsEmailLike ? "hidden" : "active",
      city,
      region,
      country_code: countryCode,
      summary: null,
      organization_name: null,
      availability: null,
      verification_status: "unverified",
      confidence: confidence ?? 0.5,
      completeness_score:
        Math.round(
          (completenessChecks.filter(Boolean).length /
            completenessChecks.length) *
            10000,
        ) / 10000,
      // Filled in after contact points are planned.
      contactability_score: 0,
      image_url: imageUrl,
      image_source: imageUrl ? sourceName : null,
    });

    categories.forEach((category, index) => {
      const role = CATEGORY_ROLES[category];
      if (!role) {
        bump("entity_category_unmapped");
        return;
      }
      roles.push({
        entity_public_id: publicId,
        role_slug: role.slug,
        role_name: role.name,
        role_category: role.category,
        is_primary: index === 0,
        source_name: sourceName,
        import_key: sha256Hex(`role|${publicId}|${role.slug}`),
      });
    });

    const genreRaw = text(row, "genre");
    if (genreRaw) {
      const seenSlugs = new Set<string>();
      for (const part of genreRaw.split(/[,;/|]/)) {
        const key = part.trim().toLowerCase().replace(/\s+/g, " ");
        if (!key || key === "all") continue;
        const term = GENRE_TERMS[key];
        if (!term) {
          bump("genre_term_unmapped");
          continue;
        }
        if (seenSlugs.has(term.slug)) continue;
        seenSlugs.add(term.slug);
        terms.push({
          entity_public_id: publicId,
          taxonomy: "genre",
          slug: term.slug,
          name: term.name,
          source_name: sourceName,
        });
      }
    }

    for (const { field, scheme } of IDENTIFIER_FIELDS) {
      const raw = text(row, field);
      if (!raw) continue;
      const seen = new Set<string>();
      for (const candidate of raw.split(/[;\s]+/)) {
        const value = candidate.trim().replace(/[),.]+$/, "");
        if (!value) continue;
        if (EMAIL_LIKE.test(value) && !value.includes("://")) {
          bump("identifier_email_like_dropped");
          continue;
        }
        const normalized = normalizeUrl(value);
        if (!normalized) {
          bump("identifier_invalid_url");
          continue;
        }
        if (seen.has(normalized)) continue;
        seen.add(normalized);
        identifiers.push({
          entity_public_id: publicId,
          scheme,
          value,
          normalized_value: normalized,
          url: /^https?:\/\//i.test(value) ? value : `https://${value}`,
          source_name: sourceName,
        });
      }
    }
    const twitter = text(row, "twitter_handles");
    if (twitter) {
      for (const candidate of twitter.split(/[;\s]+/)) {
        const handle = normalizeHandle(candidate);
        if (!handle) {
          bump("identifier_invalid_twitter_handle");
          continue;
        }
        identifiers.push({
          entity_public_id: publicId,
          scheme: "twitter",
          value: handle,
          normalized_value: handle,
          url: `https://twitter.com/${handle}`,
          source_name: sourceName,
        });
      }
    }

    // Private preservation of workbook-only facts. Bio is excluded on
    // purpose (rights review); it is counted, never copied.
    if (text(row, "bio")) bump("entity_bio_excluded_rights_review");
    const claimFields: [string, string][] = [
      ["description", text(row, "description")],
      ["artist_type", artistType],
      ["followers_raw", text(row, "followers")],
      ["genre_raw", genreRaw],
      ["platform_source", text(row, "platform_source")],
    ];
    for (const [fieldName, value] of claimFields) {
      if (!value) continue;
      fieldClaims.push({
        entity_public_id: publicId,
        field_name: fieldName,
        value,
        source_name: sourceName,
        import_key: sha256Hex(
          `claim|${publicId}|${fieldName}|${sha256Hex(value)}`,
        ),
      });
    }
  }

  const contactPoints: ContactPointPayload[] = [];
  const contactKeys = new Set<string>();
  const entitiesWithContact = new Set<string>();
  let emailContactPoints = 0;
  let phoneContactPoints = 0;
  for (const row of sheets.contactPoints) {
    const publicId = text(row, "entity_id");
    const channelRaw = text(row, "contact_type").toLowerCase();
    const value = text(row, "value_private");
    if (!entityIds.has(publicId)) {
      bump("contact_orphan_entity");
      continue;
    }
    if (channelRaw !== "email" && channelRaw !== "phone") {
      bump("contact_unknown_channel");
      continue;
    }
    const normalized =
      channelRaw === "email" ? normalizeEmail(value) : normalizePhone(value);
    if (!normalized) {
      bump(`contact_invalid_${channelRaw}`);
      continue;
    }
    const importKey = sha256Hex(
      `contact|${publicId}|${channelRaw}|${normalized}`,
    );
    if (contactKeys.has(importKey)) {
      bump("contact_duplicate_in_workbook");
      continue;
    }
    contactKeys.add(importKey);
    const datasets = splitSemicolon(text(row, "source_datasets"));
    const sourceName = datasets[0] ?? entitySourceName.get(publicId) ?? null;
    if (sourceName) sourceNames.add(sourceName);
    contactPoints.push({
      entity_public_id: publicId,
      channel: channelRaw,
      value,
      normalized_value: normalized,
      visibility: "private",
      lawful_basis: options.contactBasis,
      consent_status: "unknown",
      verification_status: "unverified",
      source_name: sourceName,
      import_key: importKey,
    });
    entitiesWithContact.add(publicId);
    if (channelRaw === "email") emailContactPoints += 1;
    else phoneContactPoints += 1;
  }

  // Contactability mirrors the public view predicate: a stored route only
  // counts when a lawful basis was recorded.
  if (options.contactBasis) {
    for (const entity of entities) {
      if (entitiesWithContact.has(entity.public_id)) {
        entity.contactability_score = 0.7;
      }
    }
  }

  const sourceRecords: SourceRecordPayload[] = [];
  const sourceRecordKeys = new Set<string>();
  for (const row of sheets.sourceRecords) {
    const publicId = text(row, "entity_id");
    const dataset = text(row, "source_dataset");
    if (!entityIds.has(publicId)) {
      bump("source_record_orphan_entity");
      continue;
    }
    if (!dataset) {
      bump("source_record_missing_dataset");
      continue;
    }
    sourceNames.add(dataset);
    // source_record_id alone is not unique in the workbook (Master
    // Contacts rows share/blank it); the file/sheet/row composite is.
    const sourceRecordId = [
      dataset,
      text(row, "source_file"),
      text(row, "source_sheet"),
      text(row, "source_row"),
      text(row, "source_record_id"),
    ].join("|");
    const raw: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(row)) {
      if (value !== undefined && value !== null && value !== "") {
        raw[key] = value;
      }
    }
    const contentHash = sha256Hex(stableStringify(raw));
    const dedupeKey = `${dataset}|${sourceRecordId}|${contentHash}`;
    if (sourceRecordKeys.has(dedupeKey)) {
      bump("source_record_duplicate_in_workbook");
      continue;
    }
    sourceRecordKeys.add(dedupeKey);
    sourceRecords.push({
      entity_public_id: publicId,
      source_name: dataset,
      source_record_id: sourceRecordId,
      content_hash: contentHash,
      raw,
      normalized: {
        entity_public_id: publicId,
        category: text(row, "category") || null,
        entity_type: text(row, "entity_type") || null,
        platform_source: text(row, "platform_source") || null,
        match_reasons: splitSemicolon(text(row, "match_reasons")),
      },
      match_status: "matched",
    });
  }

  const matchCandidates: MatchCandidatePayload[] = [];
  const candidateKeys = new Set<string>();
  const decisionMap: Record<string, MatchCandidatePayload["decision"]> = {
    pending: "pending",
    merge: "merge",
    separate: "separate",
    needs_info: "needs_info",
    "needs info": "needs_info",
  };
  for (const row of sheets.reviewQueue) {
    const left = text(row, "entity_id_a");
    const right = text(row, "entity_id_b");
    if (!entityIds.has(left) || !entityIds.has(right)) {
      bump("review_pair_orphan_entity");
      continue;
    }
    if (left === right) {
      bump("review_pair_self");
      continue;
    }
    const pair = [left, right].sort();
    const importKey = sha256Hex(`candidate|${pair[0]}|${pair[1]}`);
    if (candidateKeys.has(importKey)) {
      bump("review_pair_duplicate_in_workbook");
      continue;
    }
    candidateKeys.add(importKey);
    const decisionRaw = text(row, "decision").toLowerCase();
    const decision = decisionMap[decisionRaw];
    if (!decision) bump("review_pair_decision_unknown_defaulted_pending");
    matchCandidates.push({
      left_public_id: left,
      right_public_id: right,
      // The workbook carries no numeric score for review pairs. 0.5 is a
      // neutral placeholder meaning "unscored, human review required";
      // it must not be read as a measured match probability.
      match_probability: 0.5,
      match_reasons: [
        text(row, "reason") || "workbook_review_queue",
        {
          source: "master_workbook_review_queue",
          records_a: Number(row["records_a"] ?? 0) || null,
          records_b: Number(row["records_b"] ?? 0) || null,
          type_a: text(row, "type_a") || null,
          type_b: text(row, "type_b") || null,
        },
      ],
      decision: decision ?? "pending",
      import_key: importKey,
    });
  }

  const sources: SourcePayload[] = Array.from(sourceNames)
    .sort()
    .map((name) => ({
      name,
      source_type: "import" as const,
      license_or_terms: options.licenseOrTerms,
      contact_basis: options.contactBasis,
      notes:
        "Canonical dataset inside the Artispreneur Music Talent Index " +
        "master workbook. Contact values stay in the private layer; " +
        "no outreach basis is implied by storage.",
    }));

  const artistSet = new Set(sheets.artistEntityIds);
  const industrySet = new Set(sheets.industryEntityIds);
  const plannedCounts: Record<string, number> = {
    "Canonical entities after dedupe": entities.length,
    "Artist entities": artistSet.size,
    "Industry entities": industrySet.size,
    "Source records ingested": sourceRecords.length,
    "Unique private contact points": contactPoints.length,
    "Review queue pairs": matchCandidates.length,
    "Entities with any contact route": entitiesWithContact.size,
  };
  const reconciliation: WorkbookImportReport["reconciliation"] = {};
  for (const [metric, actual] of Object.entries(plannedCounts)) {
    const expected = sheets.scorecard[metric];
    if (typeof expected === "number") {
      reconciliation[metric] = {
        expected,
        actual,
        match: expected === actual,
      };
    }
  }

  return {
    sources,
    entities,
    roles,
    terms,
    identifiers,
    contactPoints,
    fieldClaims,
    metrics,
    sourceRecords,
    matchCandidates,
    report: {
      fileName: options.fileName,
      fileSha256: options.fileSha256,
      contactBasisRecorded: Boolean(options.contactBasis),
      rowsRead: {
        entities: sheets.entities.length,
        contactPoints: sheets.contactPoints.length,
        sourceRecords: sheets.sourceRecords.length,
        reviewQueue: sheets.reviewQueue.length,
      },
      planned: {
        sources: sources.length,
        entities: entities.length,
        artistEntities: artistSet.size,
        industryEntities: industrySet.size,
        entitiesInBothSheets: Array.from(artistSet).filter((id) =>
          industrySet.has(id),
        ).length,
        hiddenEntities,
        roles: roles.length,
        genreTerms: terms.length,
        identifiers: identifiers.length,
        contactPoints: contactPoints.length,
        emailContactPoints,
        phoneContactPoints,
        entitiesWithContactPoint: entitiesWithContact.size,
        fieldClaims: fieldClaims.length,
        metrics: metrics.length,
        entitiesWithImageUrl,
        artistEntitiesWithPublicLink,
        sourceRecords: sourceRecords.length,
        matchCandidates: matchCandidates.length,
      },
      quarantine,
      reconciliation,
    },
  };
}

/** Columns of the migration 063 public view. Anything beyond this list in
 * a public payload is a leak by construction. */
export const PUBLIC_VIEW_COLUMNS = [
  "id",
  "public_id",
  "entity_type",
  "canonical_name",
  "status",
  "city",
  "region",
  "country_code",
  "summary",
  "organization_name",
  "availability",
  "verification_status",
  "confidence",
  "completeness_score",
  "contactability_score",
  "last_verified_at",
  "updated_at",
  "aliases",
  "roles",
  "genres",
  "skills",
  "instruments",
  "languages",
  "contact_route_exists",
] as const;

const PRIVATE_COLUMN_PATTERN =
  /(email|phone|contact_value|value_private|normalized_value|lawful_basis|consent|raw)/i;

export interface PublicLeakageReport {
  columnsChecked: number;
  privateColumns: string[];
  rowsChecked: number;
  emailLikeValues: number;
  exactPrivateValueHits: number;
  contactRouteExistsTrue: number;
  clean: boolean;
}

/**
 * Leakage proof over public-view rows. Returns counts only; private values
 * are compared in-process and never returned or logged. Exact-hit checking
 * tokenizes public text so a stored email/phone appearing anywhere in a
 * public field is caught without an O(rows x values) scan.
 */
export function scanPublicRows(
  columns: string[],
  rows: Record<string, unknown>[],
  privateValues: readonly string[],
): PublicLeakageReport {
  const privateColumns = columns.filter(
    (column) =>
      PRIVATE_COLUMN_PATTERN.test(column) &&
      column !== "contact_route_exists",
  );
  const privateSet = new Set<string>();
  for (const value of privateValues) {
    const normalized = value.trim().toLowerCase();
    if (normalized.length >= 4) privateSet.add(normalized);
  }
  let emailLikeValues = 0;
  let exactPrivateValueHits = 0;
  let contactRouteExistsTrue = 0;
  for (const row of rows) {
    if (row["contact_route_exists"] === true || row["contact_route_exists"] === 1) {
      contactRouteExistsTrue += 1;
    }
    for (const value of Object.values(row)) {
      if (value === null || value === undefined) continue;
      const textValue = Array.isArray(value)
        ? value.join(" ")
        : String(value);
      if (EMAIL_LIKE.test(textValue)) emailLikeValues += 1;
      for (const token of textValue.toLowerCase().split(/[\s,;|]+/)) {
        if (token && privateSet.has(token)) exactPrivateValueHits += 1;
      }
      if (privateSet.has(textValue.trim().toLowerCase())) {
        exactPrivateValueHits += 1;
      }
    }
  }
  return {
    columnsChecked: columns.length,
    privateColumns,
    rowsChecked: rows.length,
    emailLikeValues,
    exactPrivateValueHits,
    contactRouteExistsTrue,
    clean:
      privateColumns.length === 0 &&
      emailLikeValues === 0 &&
      exactPrivateValueHits === 0,
  };
}
