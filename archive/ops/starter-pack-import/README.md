# Starter-pack import tooling — Artispreneur website Supabase consolidation (2026-09-23)

One-shot archive of the scripts and artifacts used to consolidate everything
Artispreneur into the **website** Supabase project (`nzkhlyqikntykqnlerkj`).

Final state (verified 2026-09-23): `directory_listings` = **138,660 rows**
(44,810 from Prospect Pal via `postgres_fdw`, 45,941 net-new legacy contacts,
47,909 net-new starter-pack rows), 82,472 verified, zero duplicate groups on
`(category, lower(name), coalesce(lower(contact_email), ''))`.
Full app schema (001 + 002/003/005/006/007/008) installed; `004_rls_hardening.sql`
deliberately NOT applied.

## Files

| File | Purpose |
|---|---|
| `seed-contacts.json` | Canonical extraction artifact: 96,951 parsed rows from all Artist Starter Pack Drive folders (519 files, zero parse failures). |
| `REPORT.md` | Extraction report (row counts, sources, caveats). |
| `parse_all.py` / `stage2.py` | Drive walk + parse into `seed-contacts.json` (project-agnostic). |
| `gen_seed_batches.py` | Splits seed rows into idempotent SQL batches. |
| `apply_seed_bulk.py` | Applies the 194 seed batches with retry-and-verify (bulk process exited 0). |
| `gen_verify_batches.py` | Verified-flag promotion batches (pattern to reuse for future imports). |
| `copy_directory_prospect_to_website.py` | REST copy of Prospect Pal → website project (idempotent). |
| `fdw_copy.py` | Server-side `postgres_fdw` copy used for the 44,810-row transfer (~30s). |
| `mgmt_q.py` | Read-only Supabase management-API query helper. |

## Credentials

No credentials are stored in these files. They read from env vars at runtime:
`SUPABASE_MGMT_TOKEN`, `PROSPECT_DB_PASSWORD`, etc. (never commit values).

## Known caveats (from the 2026-09-23 consolidation)

- Duplicate-skipped starter-pack rows got `verified=true` promoted, but richer
  fields were not fully merged into the winning row — some duplicates may lack
  phone, URL, description, genre, location, or source provenance until an
  enrichment merge is run.
- Malformed extraction records need deterministic review (see REPORT.md).
- Migration 008's effects (subscription_seats, tier idx/constraint, is_pro
  backfill) still need explicit verification.
