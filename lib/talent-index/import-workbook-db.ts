/**
 * Database writers for the master-workbook Talent Index import.
 *
 * Two targets, both fail-closed:
 *   1. Preview Supabase via PostgREST. Requires explicit preview env vars,
 *      an exact non-production confirmation string, and a project ref that
 *      matches the URL host. The known production project ref is denied
 *      outright, as is any URL equal to the app's configured Supabase URL.
 *      There is no production mode in this module.
 *   2. Local SQLite proof database mirroring the 063/064 talent tables and
 *      the public view, used to prove idempotency, reconciliation, and
 *      public/private separation without touching any remote database.
 *
 * Error messages carry table names and HTTP status only. Response bodies
 * are never surfaced because PostgREST errors can echo row values, and
 * contact values must never reach logs.
 */
import { createRequire } from "node:module";
import {
  PUBLIC_VIEW_COLUMNS,
  scanPublicRows,
  sha256Hex,
  type PublicLeakageReport,
  type WorkbookImportPlan,
} from "./import-workbook";

/** Known production Supabase project ref for artispreneur.com (from the
 * connector registry). A project ref is an identifier, not a credential.
 * The preview writer refuses it unconditionally. */
export const PRODUCTION_PROJECT_REF_DENYLIST = ["nzkhlyqikntykqnlerkj"];

export interface PreviewTarget {
  url: string;
  serviceRoleKey: string;
  projectRef: string;
}

export function assertPreviewTarget(
  env: Record<string, string | undefined>,
): PreviewTarget {
  const url = env["TALENT_INDEX_PREVIEW_SUPABASE_URL"]?.trim();
  const serviceRoleKey =
    env["TALENT_INDEX_PREVIEW_SUPABASE_SERVICE_ROLE_KEY"]?.trim();
  const projectRef = env["TALENT_INDEX_PREVIEW_PROJECT_REF"]?.trim();
  const confirm = env["TALENT_INDEX_PREVIEW_CONFIRM"]?.trim();
  const missing = [
    !url && "TALENT_INDEX_PREVIEW_SUPABASE_URL",
    !serviceRoleKey && "TALENT_INDEX_PREVIEW_SUPABASE_SERVICE_ROLE_KEY",
    !projectRef && "TALENT_INDEX_PREVIEW_PROJECT_REF",
    !confirm && "TALENT_INDEX_PREVIEW_CONFIRM",
  ].filter(Boolean);
  if (missing.length > 0) {
    throw new Error(
      `Preview target not configured. Missing: ${missing.join(", ")}. ` +
        "Refusing to write anywhere remote.",
    );
  }
  if (confirm !== "non-production-preview") {
    throw new Error(
      'TALENT_INDEX_PREVIEW_CONFIRM must be exactly "non-production-preview". ' +
        "Refusing to write anywhere remote.",
    );
  }
  let parsed: URL;
  try {
    parsed = new URL(url as string);
  } catch {
    throw new Error("TALENT_INDEX_PREVIEW_SUPABASE_URL is not a valid URL.");
  }
  if (parsed.protocol !== "https:") {
    throw new Error("Preview Supabase URL must be https.");
  }
  const expectedHost = `${projectRef}.supabase.co`;
  if (parsed.hostname !== expectedHost) {
    throw new Error(
      "Preview project ref does not match the preview URL host. " +
        "Refusing to write anywhere remote.",
    );
  }
  if (PRODUCTION_PROJECT_REF_DENYLIST.includes(projectRef as string)) {
    throw new Error(
      "Preview project ref is the known production project. " +
        "Refusing to write anywhere remote.",
    );
  }
  for (const appUrlKey of ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL"]) {
    const appUrl = env[appUrlKey]?.trim();
    if (appUrl && appUrl.replace(/\/+$/, "") === (url as string).replace(/\/+$/, "")) {
      throw new Error(
        `Preview URL equals ${appUrlKey} (the app-configured database). ` +
          "Refusing to write anywhere remote.",
      );
    }
  }
  return {
    url: (url as string).replace(/\/+$/, ""),
    serviceRoleKey: serviceRoleKey as string,
    projectRef: projectRef as string,
  };
}

type FetchImpl = typeof fetch;

const CHUNK = 500;

function chunks<T>(items: T[], size = CHUNK): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

export interface SupabaseApplyReport {
  projectRef: string;
  attempted: Record<string, number>;
  /** Exact row counts after import, for reconciliation. */
  countsAfter: Record<string, number>;
}

async function postgrestUpsert(
  target: PreviewTarget,
  fetchImpl: FetchImpl,
  table: string,
  rows: Record<string, unknown>[],
  onConflict: string,
  resolution: "merge-duplicates" | "ignore-duplicates",
  select?: string,
): Promise<Record<string, unknown>[]> {
  const returned: Record<string, unknown>[] = [];
  for (const chunk of chunks(rows)) {
    if (chunk.length === 0) continue;
    const query = new URLSearchParams(onConflict ? { on_conflict: onConflict } : {});
    if (select) query.set("select", select);
    const response = await fetchImpl(
      `${target.url}/rest/v1/${table}?${query.toString()}`,
      {
        method: "POST",
        headers: {
          apikey: target.serviceRoleKey,
          Authorization: `Bearer ${target.serviceRoleKey}`,
          "Content-Type": "application/json",
          Prefer: `resolution=${resolution},return=${
            select ? "representation" : "minimal"
          }`,
        },
        body: JSON.stringify(chunk),
      },
    );
    if (!response.ok) {
      // Body intentionally not read into the message: it can echo values.
      throw new Error(
        `Preview upsert into ${table} failed with HTTP ${response.status}. ` +
          "No response body is included to avoid leaking row values.",
      );
    }
    if (select) {
      const body = (await response.json()) as Record<string, unknown>[];
      returned.push(...body);
    }
  }
  return returned;
}

async function postgrestCount(
  target: PreviewTarget,
  fetchImpl: FetchImpl,
  table: string,
): Promise<number> {
  const response = await fetchImpl(
    `${target.url}/rest/v1/${table}?select=id&limit=1`,
    {
      method: "GET",
      headers: {
        apikey: target.serviceRoleKey,
        Authorization: `Bearer ${target.serviceRoleKey}`,
        Prefer: "count=exact",
      },
    },
  );
  if (!response.ok) {
    throw new Error(
      `Preview count of ${table} failed with HTTP ${response.status}.`,
    );
  }
  const range = response.headers.get("content-range") ?? "";
  const total = Number(range.split("/")[1]);
  if (!Number.isFinite(total)) {
    throw new Error(`Preview count of ${table} returned no exact total.`);
  }
  return total;
}

/**
 * Apply a workbook plan to a verified preview Supabase project.
 * Migrations 063, 064 and 065 must already be applied to that preview project;
 * this writer never runs DDL. Every table write is an upsert on a
 * deterministic conflict target, so rerunning the same workbook is a no-op
 * apart from refreshing import-owned entity fields.
 */
export async function applyPlanToPreviewSupabase(
  plan: WorkbookImportPlan,
  target: PreviewTarget,
  fetchImpl: FetchImpl = fetch,
): Promise<SupabaseApplyReport> {
  const attempted: Record<string, number> = {};
  const track = (table: string, count: number) => {
    attempted[table] = count;
  };

  const sourceRows = await postgrestUpsert(
    target,
    fetchImpl,
    "talent_sources",
    plan.sources.map((s) => ({ ...s })),
    "name",
    "merge-duplicates",
    "id,name",
  );
  track("talent_sources", plan.sources.length);
  const sourceIdByName = new Map(
    sourceRows.map((row) => [String(row["name"]), String(row["id"])]),
  );
  const sourceId = (name: string | null) =>
    name ? sourceIdByName.get(name) ?? null : null;

  // One batch per source dataset per workbook file hash.
  const batchPayloads = plan.sources.map((source) => ({
    source_id: sourceIdByName.get(source.name),
    file_name: plan.report.fileName,
    file_sha256: plan.report.fileSha256,
    row_count: plan.sourceRecords.filter((r) => r.source_name === source.name)
      .length,
    imported_by: "talent-index-workbook-import",
    status: "landed",
    report: {
      planned: plan.report.planned,
      quarantine: plan.report.quarantine,
      reconciliation: plan.report.reconciliation,
      contactBasisRecorded: plan.report.contactBasisRecorded,
    },
  }));
  await postgrestUpsert(
    target,
    fetchImpl,
    "talent_import_batches",
    batchPayloads,
    "source_id,file_sha256",
    "ignore-duplicates",
  );
  track("talent_import_batches", batchPayloads.length);
  const batchRows: Record<string, unknown>[] = [];
  for (const source of plan.sources) {
    const query = new URLSearchParams({
      select: "id,source_id",
      source_id: `eq.${sourceIdByName.get(source.name)}`,
      file_sha256: `eq.${plan.report.fileSha256}`,
    });
    const response = await fetchImpl(
      `${target.url}/rest/v1/talent_import_batches?${query.toString()}`,
      {
        headers: {
          apikey: target.serviceRoleKey,
          Authorization: `Bearer ${target.serviceRoleKey}`,
        },
      },
    );
    if (!response.ok) {
      throw new Error(
        `Preview batch lookup failed with HTTP ${response.status}.`,
      );
    }
    batchRows.push(
      ...((await response.json()) as Record<string, unknown>[]),
    );
  }
  const batchIdBySourceId = new Map(
    batchRows.map((row) => [String(row["source_id"]), String(row["id"])]),
  );

  const entityRows = await postgrestUpsert(
    target,
    fetchImpl,
    "talent_entities",
    plan.entities.map((e) => ({ ...e, updated_at: new Date().toISOString() })),
    "public_id",
    "merge-duplicates",
    "id,public_id",
  );
  track("talent_entities", plan.entities.length);
  const entityIdByPublicId = new Map(
    entityRows.map((row) => [String(row["public_id"]), String(row["id"])]),
  );
  const entityId = (publicId: string) => {
    const id = entityIdByPublicId.get(publicId);
    if (!id) throw new Error("Entity upsert did not return every APX id.");
    return id;
  };

  const roleDefs = new Map<string, Record<string, unknown>>();
  for (const role of plan.roles) {
    roleDefs.set(role.role_slug, {
      slug: role.role_slug,
      name: role.role_name,
      category: role.role_category,
    });
  }
  const roleRows = await postgrestUpsert(
    target,
    fetchImpl,
    "talent_roles",
    Array.from(roleDefs.values()),
    "slug",
    "merge-duplicates",
    "id,slug",
  );
  const roleIdBySlug = new Map(
    roleRows.map((row) => [String(row["slug"]), String(row["id"])]),
  );

  const termDefs = new Map<string, Record<string, unknown>>();
  for (const term of plan.terms) {
    termDefs.set(`${term.taxonomy}|${term.slug}`, {
      taxonomy: term.taxonomy,
      slug: term.slug,
      name: term.name,
    });
  }
  const termRows = await postgrestUpsert(
    target,
    fetchImpl,
    "talent_taxonomy_terms",
    Array.from(termDefs.values()),
    "taxonomy,slug",
    "merge-duplicates",
    "id,taxonomy,slug",
  );
  const termIdByKey = new Map(
    termRows.map((row) => [
      `${String(row["taxonomy"])}|${String(row["slug"])}`,
      String(row["id"]),
    ]),
  );

  await postgrestUpsert(
    target,
    fetchImpl,
    "talent_entity_roles",
    plan.roles.map((role) => ({
      entity_id: entityId(role.entity_public_id),
      role_id: roleIdBySlug.get(role.role_slug),
      is_primary: role.is_primary,
      source_id: sourceId(role.source_name),
      confidence: 0.9,
      import_key: role.import_key,
    })),
    "import_key",
    "ignore-duplicates",
  );
  track("talent_entity_roles", plan.roles.length);

  await postgrestUpsert(
    target,
    fetchImpl,
    "talent_entity_terms",
    plan.terms.map((term) => ({
      entity_id: entityId(term.entity_public_id),
      term_id: termIdByKey.get(`${term.taxonomy}|${term.slug}`),
      source_id: sourceId(term.source_name),
      confidence: 0.8,
    })),
    "entity_id,term_id",
    "ignore-duplicates",
  );
  track("talent_entity_terms", plan.terms.length);

  await postgrestUpsert(
    target,
    fetchImpl,
    "talent_external_identifiers",
    plan.identifiers.map((identifier) => ({
      entity_id: entityId(identifier.entity_public_id),
      scheme: identifier.scheme,
      value: identifier.value,
      normalized_value: identifier.normalized_value,
      url: identifier.url,
      source_id: sourceId(identifier.source_name),
      confidence: 0.9,
    })),
    "entity_id,scheme,normalized_value",
    "ignore-duplicates",
  );
  track("talent_external_identifiers", plan.identifiers.length);

  await postgrestUpsert(
    target,
    fetchImpl,
    "talent_contact_points",
    plan.contactPoints.map((point) => ({
      entity_id: entityId(point.entity_public_id),
      channel: point.channel,
      value: point.value,
      normalized_value: point.normalized_value,
      visibility: point.visibility,
      lawful_basis: point.lawful_basis,
      consent_status: point.consent_status,
      verification_status: point.verification_status,
      source_id: sourceId(point.source_name),
      import_key: point.import_key,
    })),
    "import_key",
    "ignore-duplicates",
  );
  track("talent_contact_points", plan.contactPoints.length);

  await postgrestUpsert(
    target,
    fetchImpl,
    "talent_field_claims",
    plan.fieldClaims.map((claim) => ({
      entity_id: entityId(claim.entity_public_id),
      field_name: claim.field_name,
      value: claim.value,
      source_id: sourceId(claim.source_name),
      confidence: 0.8,
      status: "accepted",
      import_key: claim.import_key,
    })),
    "import_key",
    "ignore-duplicates",
  );
  track("talent_field_claims", plan.fieldClaims.length);

  await postgrestUpsert(
    target,
    fetchImpl,
    "talent_metrics",
    plan.metrics.map((metric) => ({
      entity_id: entityId(metric.entity_public_id),
      platform: metric.platform,
      metric: metric.metric,
      value: metric.value,
      observed_at: new Date().toISOString(),
      source_id: sourceId(metric.source_name),
    })),
    "",
    "ignore-duplicates",
  );
  track("talent_metrics", plan.metrics.length);

  await postgrestUpsert(
    target,
    fetchImpl,
    "talent_source_records",
    plan.sourceRecords.map((record) => ({
      batch_id:
        batchIdBySourceId.get(sourceIdByName.get(record.source_name) ?? "") ??
        null,
      source_id: sourceIdByName.get(record.source_name),
      source_record_id: record.source_record_id,
      content_hash: record.content_hash,
      raw: record.raw,
      normalized: record.normalized,
      match_status: record.match_status,
      canonical_entity_id: entityId(record.entity_public_id),
    })),
    "source_id,source_record_id,content_hash",
    "ignore-duplicates",
  );
  track("talent_source_records", plan.sourceRecords.length);

  await postgrestUpsert(
    target,
    fetchImpl,
    "talent_match_candidates",
    plan.matchCandidates.map((candidate) => ({
      left_entity_id: entityId(candidate.left_public_id),
      right_entity_id: entityId(candidate.right_public_id),
      match_probability: candidate.match_probability,
      match_reasons: candidate.match_reasons,
      decision: candidate.decision,
      import_key: candidate.import_key,
    })),
    "import_key",
    "ignore-duplicates",
  );
  track("talent_match_candidates", plan.matchCandidates.length);

  const countsAfter: Record<string, number> = {};
  for (const table of [
    "talent_entities",
    "talent_contact_points",
    "talent_source_records",
    "talent_match_candidates",
    "talent_entity_roles",
    "talent_external_identifiers",
    "talent_field_claims",
  ]) {
    countsAfter[table] = await postgrestCount(target, fetchImpl, table);
  }

  return { projectRef: target.projectRef, attempted, countsAfter };
}

/* ------------------------------------------------------------------ */
/* Local SQLite proof                                                  */
/* ------------------------------------------------------------------ */

interface SqliteStatement {
  run: (...params: unknown[]) => unknown;
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
  all: (...params: unknown[]) => Record<string, unknown>[];
}
interface SqliteDatabase {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
  close: () => void;
}

function openSqlite(path: string): SqliteDatabase {
  const require = createRequire(import.meta.url);
  const { DatabaseSync } = require("node:sqlite") as {
    DatabaseSync: new (path: string) => SqliteDatabase;
  };
  return new DatabaseSync(path);
}

/** Deterministic UUID-shaped id for proof rows, derived from a stable key. */
function proofUuid(key: string): string {
  const hash = sha256Hex(key);
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    `4${hash.slice(13, 16)}`,
    `8${hash.slice(17, 20)}`,
    hash.slice(20, 32),
  ].join("-");
}

const SQLITE_SCHEMA = `
create table if not exists talent_sources (
  id text primary key, name text not null unique, source_type text not null,
  license_or_terms text not null, contact_basis text, notes text
);
create table if not exists talent_import_batches (
  id text primary key, source_id text not null, file_name text,
  file_sha256 text, row_count integer, status text not null,
  unique (source_id, file_sha256)
);
create table if not exists talent_entities (
  id text primary key, public_id text not null unique,
  entity_type text not null, canonical_name text not null, sort_name text,
  status text not null, city text, region text, country_code text,
  summary text, organization_name text, availability text,
  verification_status text not null, confidence real not null,
  completeness_score real not null, contactability_score real not null,
  last_verified_at text, updated_at text
);
create table if not exists talent_roles (
  id text primary key, slug text not null unique, name text not null,
  category text not null
);
create table if not exists talent_entity_roles (
  id text primary key, entity_id text not null, role_id text not null,
  is_primary integer not null default 0, source_id text,
  import_key text unique
);
create table if not exists talent_taxonomy_terms (
  id text primary key, taxonomy text not null, slug text not null,
  name text not null, unique (taxonomy, slug)
);
create table if not exists talent_entity_terms (
  entity_id text not null, term_id text not null, source_id text,
  primary key (entity_id, term_id)
);
create table if not exists talent_external_identifiers (
  id text primary key, entity_id text not null, scheme text not null,
  value text not null, normalized_value text not null, url text,
  source_id text, unique (entity_id, scheme, normalized_value)
);
create table if not exists talent_contact_points (
  id text primary key, entity_id text not null, channel text not null,
  value text, normalized_value text, route_entity_id text,
  visibility text not null, lawful_basis text, consent_status text not null,
  verification_status text not null, source_id text, import_key text unique
);
create table if not exists talent_field_claims (
  id text primary key, entity_id text not null, field_name text not null,
  value text not null, source_id text, import_key text unique
);
create table if not exists talent_source_records (
  id text primary key, batch_id text, source_id text not null,
  source_record_id text not null, content_hash text not null,
  raw text not null, normalized text, match_status text not null,
  canonical_entity_id text,
  unique (source_id, source_record_id, content_hash)
);
create table if not exists talent_match_candidates (
  id text primary key, left_entity_id text, right_entity_id text,
  match_probability real not null, match_reasons text not null,
  decision text not null, import_key text unique
);
create index if not exists proof_entity_roles_entity_idx
  on talent_entity_roles (entity_id);
create index if not exists proof_entity_terms_entity_idx
  on talent_entity_terms (entity_id);
create index if not exists proof_contact_points_entity_idx
  on talent_contact_points (entity_id);
create index if not exists proof_source_records_source_idx
  on talent_source_records (source_id);
create view talent_entities_public as
select
  e.id, e.public_id, e.entity_type, e.canonical_name, e.status,
  e.city, e.region, e.country_code, e.summary, e.organization_name,
  e.availability, e.verification_status, e.confidence,
  e.completeness_score, e.contactability_score, e.last_verified_at,
  e.updated_at,
  '' as aliases,
  coalesce((select group_concat(distinct r.slug)
    from talent_entity_roles er join talent_roles r on r.id = er.role_id
    where er.entity_id = e.id), '') as roles,
  coalesce((select group_concat(distinct t.slug)
    from talent_entity_terms et join talent_taxonomy_terms t on t.id = et.term_id
    where et.entity_id = e.id and t.taxonomy = 'genre'), '') as genres,
  '' as skills, '' as instruments, '' as languages,
  exists (
    select 1 from talent_contact_points cp
     where cp.entity_id = e.id
       and cp.consent_status not in ('opted_out','do_not_contact')
       and cp.verification_status <> 'bounced'
       and (cp.lawful_basis is not null or cp.consent_status = 'consented')
       and (cp.value is not null or cp.route_entity_id is not null)
  ) as contact_route_exists
from talent_entities e
where e.status not in ('hidden','merged');
`;

export interface SqliteProofReport {
  dbPath: string;
  runs: number;
  countsAfterFirstRun: Record<string, number>;
  countsAfterSecondRun: Record<string, number>;
  idempotent: boolean;
  classification: {
    entities: number;
    artistEntities: number;
    industryEntities: number;
    entitiesInBoth: number;
    hiddenEntities: number;
    publicViewRows: number;
  };
  contactPointsByChannel: Record<string, number>;
  sourceRecordsByDataset: Record<string, number>;
  leakage: PublicLeakageReport;
}

const COUNT_TABLES = [
  "talent_sources",
  "talent_import_batches",
  "talent_entities",
  "talent_entity_roles",
  "talent_entity_terms",
  "talent_external_identifiers",
  "talent_contact_points",
  "talent_field_claims",
  "talent_source_records",
  "talent_match_candidates",
];

function sqliteCounts(db: SqliteDatabase): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const table of COUNT_TABLES) {
    const row = db.prepare(`select count(*) as n from ${table}`).get();
    counts[table] = Number(row?.["n"] ?? 0);
  }
  return counts;
}

function applyPlanToSqliteOnce(
  db: SqliteDatabase,
  plan: WorkbookImportPlan,
): void {
  const sourceIdByName = new Map<string, string>();
  const insertSource = db.prepare(
    `insert into talent_sources (id,name,source_type,license_or_terms,contact_basis,notes)
     values (?,?,?,?,?,?)
     on conflict(name) do update set license_or_terms=excluded.license_or_terms,
       contact_basis=excluded.contact_basis, notes=excluded.notes`,
  );
  for (const source of plan.sources) {
    const id = proofUuid(`source|${source.name}`);
    sourceIdByName.set(source.name, id);
    insertSource.run(
      id,
      source.name,
      source.source_type,
      source.license_or_terms,
      source.contact_basis,
      source.notes,
    );
  }
  const sourceId = (name: string | null) =>
    name ? sourceIdByName.get(name) ?? null : null;

  const insertBatch = db.prepare(
    `insert into talent_import_batches (id,source_id,file_name,file_sha256,row_count,status)
     values (?,?,?,?,?,?) on conflict(source_id,file_sha256) do nothing`,
  );
  const batchIdBySource = new Map<string, string>();
  for (const source of plan.sources) {
    const id = proofUuid(
      `batch|${source.name}|${plan.report.fileSha256}`,
    );
    batchIdBySource.set(source.name, id);
    insertBatch.run(
      id,
      sourceIdByName.get(source.name),
      plan.report.fileName,
      plan.report.fileSha256,
      plan.sourceRecords.filter((r) => r.source_name === source.name).length,
      "landed",
    );
  }

  const entityIdByPublicId = new Map<string, string>();
  const insertEntity = db.prepare(
    `insert into talent_entities
       (id,public_id,entity_type,canonical_name,sort_name,status,city,region,
        country_code,summary,organization_name,availability,verification_status,
        confidence,completeness_score,contactability_score,last_verified_at,updated_at)
     values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,null,?)
     on conflict(public_id) do update set
       entity_type=excluded.entity_type, canonical_name=excluded.canonical_name,
       sort_name=excluded.sort_name, status=excluded.status, city=excluded.city,
       region=excluded.region, country_code=excluded.country_code,
       confidence=excluded.confidence,
       completeness_score=excluded.completeness_score,
       contactability_score=excluded.contactability_score,
       updated_at=excluded.updated_at`,
  );
  const now = new Date().toISOString();
  for (const entity of plan.entities) {
    const id = proofUuid(`entity|${entity.public_id}`);
    entityIdByPublicId.set(entity.public_id, id);
    insertEntity.run(
      id,
      entity.public_id,
      entity.entity_type,
      entity.canonical_name,
      entity.sort_name,
      entity.status,
      entity.city,
      entity.region,
      entity.country_code,
      entity.summary,
      entity.organization_name,
      entity.availability,
      entity.verification_status,
      entity.confidence,
      entity.completeness_score,
      entity.contactability_score,
      now,
    );
  }
  const entityId = (publicId: string) => {
    const id = entityIdByPublicId.get(publicId);
    if (!id) throw new Error("SQLite proof entity mapping missing.");
    return id;
  };

  const insertRole = db.prepare(
    `insert into talent_roles (id,slug,name,category) values (?,?,?,?)
     on conflict(slug) do update set name=excluded.name, category=excluded.category`,
  );
  const roleIdBySlug = new Map<string, string>();
  for (const role of plan.roles) {
    if (roleIdBySlug.has(role.role_slug)) continue;
    const id = proofUuid(`role|${role.role_slug}`);
    roleIdBySlug.set(role.role_slug, id);
    insertRole.run(id, role.role_slug, role.role_name, role.role_category);
  }
  const insertEntityRole = db.prepare(
    `insert into talent_entity_roles (id,entity_id,role_id,is_primary,source_id,import_key)
     values (?,?,?,?,?,?) on conflict(import_key) do nothing`,
  );
  for (const role of plan.roles) {
    insertEntityRole.run(
      proofUuid(role.import_key),
      entityId(role.entity_public_id),
      roleIdBySlug.get(role.role_slug),
      role.is_primary ? 1 : 0,
      sourceId(role.source_name),
      role.import_key,
    );
  }

  const insertTerm = db.prepare(
    `insert into talent_taxonomy_terms (id,taxonomy,slug,name) values (?,?,?,?)
     on conflict(taxonomy,slug) do update set name=excluded.name`,
  );
  const termIdByKey = new Map<string, string>();
  for (const term of plan.terms) {
    const key = `${term.taxonomy}|${term.slug}`;
    if (termIdByKey.has(key)) continue;
    const id = proofUuid(`term|${key}`);
    termIdByKey.set(key, id);
    insertTerm.run(id, term.taxonomy, term.slug, term.name);
  }
  const insertEntityTerm = db.prepare(
    `insert into talent_entity_terms (entity_id,term_id,source_id)
     values (?,?,?) on conflict(entity_id,term_id) do nothing`,
  );
  for (const term of plan.terms) {
    insertEntityTerm.run(
      entityId(term.entity_public_id),
      termIdByKey.get(`${term.taxonomy}|${term.slug}`),
      sourceId(term.source_name),
    );
  }

  const insertIdentifier = db.prepare(
    `insert into talent_external_identifiers
       (id,entity_id,scheme,value,normalized_value,url,source_id)
     values (?,?,?,?,?,?,?)
     on conflict(entity_id,scheme,normalized_value) do nothing`,
  );
  for (const identifier of plan.identifiers) {
    insertIdentifier.run(
      proofUuid(
        `identifier|${identifier.entity_public_id}|${identifier.scheme}|${identifier.normalized_value}`,
      ),
      entityId(identifier.entity_public_id),
      identifier.scheme,
      identifier.value,
      identifier.normalized_value,
      identifier.url,
      sourceId(identifier.source_name),
    );
  }

  const insertContact = db.prepare(
    `insert into talent_contact_points
       (id,entity_id,channel,value,normalized_value,visibility,lawful_basis,
        consent_status,verification_status,source_id,import_key)
     values (?,?,?,?,?,?,?,?,?,?,?) on conflict(import_key) do nothing`,
  );
  for (const point of plan.contactPoints) {
    insertContact.run(
      proofUuid(point.import_key),
      entityId(point.entity_public_id),
      point.channel,
      point.value,
      point.normalized_value,
      point.visibility,
      point.lawful_basis,
      point.consent_status,
      point.verification_status,
      sourceId(point.source_name),
      point.import_key,
    );
  }

  const insertClaim = db.prepare(
    `insert into talent_field_claims (id,entity_id,field_name,value,source_id,import_key)
     values (?,?,?,?,?,?) on conflict(import_key) do nothing`,
  );
  for (const claim of plan.fieldClaims) {
    insertClaim.run(
      proofUuid(claim.import_key),
      entityId(claim.entity_public_id),
      claim.field_name,
      claim.value,
      sourceId(claim.source_name),
      claim.import_key,
    );
  }

  const insertSourceRecord = db.prepare(
    `insert into talent_source_records
       (id,batch_id,source_id,source_record_id,content_hash,raw,normalized,
        match_status,canonical_entity_id)
     values (?,?,?,?,?,?,?,?,?)
     on conflict(source_id,source_record_id,content_hash) do nothing`,
  );
  for (const record of plan.sourceRecords) {
    insertSourceRecord.run(
      proofUuid(
        `source-record|${record.source_name}|${record.source_record_id}|${record.content_hash}`,
      ),
      batchIdBySource.get(record.source_name) ?? null,
      sourceIdByName.get(record.source_name),
      record.source_record_id,
      record.content_hash,
      JSON.stringify(record.raw),
      JSON.stringify(record.normalized),
      record.match_status,
      entityId(record.entity_public_id),
    );
  }

  const insertCandidate = db.prepare(
    `insert into talent_match_candidates
       (id,left_entity_id,right_entity_id,match_probability,match_reasons,decision,import_key)
     values (?,?,?,?,?,?,?) on conflict(import_key) do nothing`,
  );
  for (const candidate of plan.matchCandidates) {
    insertCandidate.run(
      proofUuid(candidate.import_key),
      entityId(candidate.left_public_id),
      entityId(candidate.right_public_id),
      candidate.match_probability,
      JSON.stringify(candidate.match_reasons),
      candidate.decision,
      candidate.import_key,
    );
  }
}

/**
 * Build a fresh local proof database, apply the plan twice, and reconcile.
 * The file contains private contact values (it mirrors the private tables),
 * so callers must place it outside the repo and delete it after inspection.
 */
export function runSqliteProof(
  dbPath: string,
  plan: WorkbookImportPlan,
): SqliteProofReport {
  const db = openSqlite(dbPath);
  try {
    db.exec(SQLITE_SCHEMA);
    db.exec("begin");
    try {
      applyPlanToSqliteOnce(db, plan);
      db.exec("commit");
    } catch (error) {
      db.exec("rollback");
      throw error;
    }
    const countsAfterFirstRun = sqliteCounts(db);

    db.exec("begin");
    try {
      applyPlanToSqliteOnce(db, plan);
      db.exec("commit");
    } catch (error) {
      db.exec("rollback");
      throw error;
    }
    const countsAfterSecondRun = sqliteCounts(db);
    const idempotent = COUNT_TABLES.every(
      (table) => countsAfterFirstRun[table] === countsAfterSecondRun[table],
    );

    const scalar = (sql: string) =>
      Number(db.prepare(sql).get()?.["n"] ?? 0);
    const classification = {
      entities: scalar("select count(*) as n from talent_entities"),
      artistEntities: scalar(
        `select count(distinct er.entity_id) as n
           from talent_entity_roles er
           join talent_roles r on r.id = er.role_id
          where r.slug = 'artist'`,
      ),
      industryEntities: scalar(
        `select count(distinct er.entity_id) as n
           from talent_entity_roles er
           join talent_roles r on r.id = er.role_id
          where r.slug <> 'artist'`,
      ),
      entitiesInBoth: scalar(
        `select count(*) as n from (
           select er.entity_id
             from talent_entity_roles er
             join talent_roles r on r.id = er.role_id
            group by er.entity_id
           having sum(r.slug = 'artist') > 0
              and sum(r.slug <> 'artist') > 0
         )`,
      ),
      hiddenEntities: scalar(
        "select count(*) as n from talent_entities where status = 'hidden'",
      ),
      publicViewRows: scalar(
        "select count(*) as n from talent_entities_public",
      ),
    };

    const contactPointsByChannel: Record<string, number> = {};
    for (const row of db
      .prepare(
        "select channel, count(*) as n from talent_contact_points group by channel",
      )
      .all()) {
      contactPointsByChannel[String(row["channel"])] = Number(row["n"]);
    }
    const sourceRecordsByDataset: Record<string, number> = {};
    for (const row of db
      .prepare(
        `select s.name as name, count(*) as n
           from talent_source_records sr
           join talent_sources s on s.id = sr.source_id
          group by s.name`,
      )
      .all()) {
      sourceRecordsByDataset[String(row["name"])] = Number(row["n"]);
    }

    const publicRows = db
      .prepare(`select ${PUBLIC_VIEW_COLUMNS.join(", ")} from talent_entities_public`)
      .all();
    const privateValues = plan.contactPoints.flatMap((point) => [
      point.value,
      point.normalized_value,
    ]);
    const leakage = scanPublicRows(
      [...PUBLIC_VIEW_COLUMNS],
      publicRows,
      privateValues,
    );

    return {
      dbPath,
      runs: 2,
      countsAfterFirstRun,
      countsAfterSecondRun,
      idempotent,
      classification,
      contactPointsByChannel,
      sourceRecordsByDataset,
      leakage,
    };
  } finally {
    db.close();
  }
}
