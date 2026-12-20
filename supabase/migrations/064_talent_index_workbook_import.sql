-- 064_talent_index_workbook_import.sql
-- Additive idempotency keys for the Music Talent Index master-workbook
-- importer (scripts/talent-index-workbook-import.ts).
--
-- Why: migration 063 already makes entities idempotent by public_id (the
-- workbook APX- id), sources by name, source records by
-- (source_id, source_record_id, content_hash), identifiers by
-- (entity_id, scheme, normalized_value), and entity terms by primary key.
-- It does NOT give contact points, match candidates, entity roles (nullable
-- organization/title defeat its unique constraint), or field claims a
-- conflict target, so a workbook rerun would duplicate them. This migration
-- adds a deterministic import_key to those four tables plus a batch key.
--
-- import_key is a SHA-256 hash computed by the importer from non-secret
-- identity parts (APX id, channel, normalized contact value hash input,
-- role slug, candidate pair, field name + value). The stored key is a hash,
-- never a raw email or phone. Rows created outside the workbook importer
-- leave import_key null; Postgres unique indexes treat nulls as distinct,
-- so existing/manual rows are unaffected.
--
-- Preview first. Production application is Patrick's decision. Do not apply
-- from app code, CI, or an agent without his explicit approval. If this is
-- ever applied to a database that already contains duplicate import keys,
-- index creation fails loudly instead of silently merging rows; resolve
-- duplicates manually before retrying.

alter table public.talent_contact_points
  add column if not exists import_key text;
alter table public.talent_match_candidates
  add column if not exists import_key text;
alter table public.talent_entity_roles
  add column if not exists import_key text;
alter table public.talent_field_claims
  add column if not exists import_key text;

create unique index if not exists talent_contact_points_import_key_idx
  on public.talent_contact_points (import_key);
create unique index if not exists talent_match_candidates_import_key_idx
  on public.talent_match_candidates (import_key);
create unique index if not exists talent_entity_roles_import_key_idx
  on public.talent_entity_roles (import_key);
create unique index if not exists talent_field_claims_import_key_idx
  on public.talent_field_claims (import_key);

-- One landed batch per source per workbook file hash. Null file hashes stay
-- distinct, matching the import_key behavior above.
create unique index if not exists talent_import_batches_source_file_idx
  on public.talent_import_batches (source_id, file_sha256);

comment on column public.talent_contact_points.import_key is
  'Deterministic SHA-256 idempotency key from the workbook importer. Hash only; never a raw contact value.';
comment on column public.talent_match_candidates.import_key is
  'Deterministic SHA-256 idempotency key from the workbook importer (sorted APX pair).';
comment on column public.talent_entity_roles.import_key is
  'Deterministic SHA-256 idempotency key from the workbook importer.';
comment on column public.talent_field_claims.import_key is
  'Deterministic SHA-256 idempotency key from the workbook importer.';

-- RLS and grants are unchanged: migration 063 enabled RLS with no policies
-- and revoked anon/authenticated on all four tables; new columns inherit
-- that posture. The public view is unchanged and still exposes no contact
-- values, only contact_route_exists.

-- Rollback (manual, Patrick-approved only):
--   drop index if exists public.talent_import_batches_source_file_idx;
--   drop index if exists public.talent_field_claims_import_key_idx;
--   drop index if exists public.talent_entity_roles_import_key_idx;
--   drop index if exists public.talent_match_candidates_import_key_idx;
--   drop index if exists public.talent_contact_points_import_key_idx;
--   alter table public.talent_field_claims drop column if exists import_key;
--   alter table public.talent_entity_roles drop column if exists import_key;
--   alter table public.talent_match_candidates drop column if exists import_key;
--   alter table public.talent_contact_points drop column if exists import_key;
