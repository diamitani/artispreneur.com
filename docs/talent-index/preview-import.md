# Music Talent Index master-workbook preview import

Imports `Artispreneur_Music_Talent_Index_Master.xlsx` (Entities,
Contact_Points, Source_Records, Review_Queue) into the migration 063
`talent_*` tables. Artists/Industry sheets are reconciliation only; they are
subsets of Entities and are never imported twice.

Counts are canonical entities under the workbook's deterministic dedupe
rules. They are not verified unique artists or organizations, and nothing
here supports a "largest" claim.

## Safety model

- Default mode is dry-run: plan plus aggregate reconciliation, no writes.
- `--local-proof` builds a throwaway SQLite mirror of the 063/064 tables
  and public view, applies the plan twice, proves idempotency and
  public/private separation, then deletes the file unless
  `--keep-local-proof` is passed. The proof file contains private contact
  values; keep it outside the repo with 0600 permissions.
- `--apply-preview` is the only remote mode. It requires all of:
  - `TALENT_INDEX_PREVIEW_SUPABASE_URL`
  - `TALENT_INDEX_PREVIEW_SUPABASE_SERVICE_ROLE_KEY`
  - `TALENT_INDEX_PREVIEW_PROJECT_REF` matching the URL host
    (`<ref>.supabase.co`)
  - `TALENT_INDEX_PREVIEW_CONFIRM=non-production-preview`
  The known production project ref is denied outright, as is any URL equal
  to `NEXT_PUBLIC_SUPABASE_URL` / `SUPABASE_URL`. There is no production
  mode. `--check-preview-target` validates the guards without writing.
- Migrations 063 and 064 must already be applied to the preview project.
  The importer never runs DDL. Applying either migration anywhere is
  Patrick's tap.
- Output is aggregate counts only. Private emails/phones, raw rows, and
  credentials are never printed, and PostgREST error bodies are never
  surfaced because they can echo row values.

## Identity and idempotency

- Workbook `entity_id` (APX-…) becomes `talent_entities.public_id`
  verbatim; reruns upsert the same canonical entity.
- Migration 064 adds a SHA-256 `import_key` to contact points, match
  candidates, entity roles, and field claims, plus a
  `(source_id, file_sha256)` batch key. 063 alone had no conflict target
  for those tables, so reruns would have duplicated them.
- Source records use a composite `source_record_id`
  (dataset|file|sheet|row|record id) plus content hash, because the
  workbook's own record id is blank/shared for Master Contacts rows.
- Every write is an upsert on a deterministic conflict target, chunked at
  500 rows. Rerunning the same workbook is a no-op apart from refreshing
  import-owned entity fields.

## Privacy mapping

- `Entities.emails_private` / `phones_private` are dropped at parse time.
  `Contact_Points` is the only contact source, stored private with
  `consent_status=unknown`, `verification_status=unverified`.
- `lawful_basis` is null unless `--contact-basis` documents one. The
  workbook records no legal basis and mostly non-marketing status, so the
  importer does not invent one. Consequence: the public view reports
  `contact_route_exists=false` for every entity until a basis is recorded,
  even though private routes are stored. Contact requests remain
  queued-only. Free signed-in directory access is a separate surface and
  is unaffected.
- Bio text is not imported (rights review outstanding). Description,
  artist type, followers, raw genre, and platform source are preserved as
  private field claims, never as the public `summary`.
- An entity whose name itself looks like an email address imports as
  `status=hidden`, so the public view cannot leak it.
- Workbook categories become roles verbatim (`radio`, `music_blog`, …),
  not job titles. Only recognized genre terms become taxonomy terms; the
  raw genre string is kept as a private field claim.
- Review-queue pairs import as pending match candidates with
  `match_probability=0.5`, a neutral "unscored" placeholder, because the
  workbook carries no numeric score. Do not read it as a measured
  probability.

## Commands

```bash
# Dry-run against the master workbook
npx tsx scripts/talent-index-workbook-import.ts \
  --file ~/workspace/your_files/artispreneur-music-talent-index/Artispreneur_Music_Talent_Index_Master.xlsx \
  --license "Patrick-owned Artispreneur master workbook; internal Talent Index storage" \
  --dry-run

# Local proof (twice-applied SQLite mirror, deleted after)
npx tsx scripts/talent-index-workbook-import.ts \
  --file <workbook> --license "<terms>" \
  --local-proof /tmp/talent-index-workbook-proof.sqlite

# Preview guards only, no write
npx tsx scripts/talent-index-workbook-import.ts --check-preview-target

# Preview import (after Patrick approves the preview project and
# migrations 063 + 064 are applied there)
npx tsx scripts/talent-index-workbook-import.ts \
  --file <workbook> --license "<terms>" [--contact-basis "<basis>"] \
  --apply-preview
```

## Known workbook defects (Dec 20, 2026 proof)

- 1 Playlists entity has a literal Excel `#NAME?` error as its name in
  both Entities and Source_Records, with no contacts. It quarantines, so
  imported entities are 41,287 of 41,288 and source records 76,429 of
  76,430 until the workbook is fixed upstream.
- 3 phone contact points fail normalization and 1 duplicates another
  after normalization, so imported contact points are 66,572 of 66,576
  (48,818 email, 17,754 phone).
- 6 entities have email-like names and import hidden; the public view
  therefore returns 41,281 rows.
