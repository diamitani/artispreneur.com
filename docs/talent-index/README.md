# Music Talent Index V1

Local build foundation. Production migration, push, merge, deploy, outreach,
spend, pricing changes, and public scale claims require Patrick's separate
approval.

## What exists

- `supabase/migrations/063_music_talent_index.sql`: additive canonical graph.
  Existing `directory_listings`, `artist_listings`, `artist_contacts`, and
  Stagecraft venue tables are linked by foreign keys, never replaced.
- `lib/talent-index/`: normalization, entity resolution, import pipeline,
  privacy boundary, search, claim/contact rules, scorecard, synthetic sample
  generator for tests only.
- `scripts/talent-index-import.ts`: dry-run by default. Local JSON store apply
  for proof. No production apply flag in V1.
- Public search: `/talent-index`, profile: `/talent-index/[publicId]`.
- APIs: `/api/talent-index/search`, `/api/talent-index/entities/[publicId]`,
  `/api/talent-index/claim`, `/api/talent-index/contact`,
  `/api/admin/talent-index/review`.
- Admin: `/app/admin/talent-index`.

## Privacy rules

- Public surfaces read `talent_entities_public` only.
- Contact values, raw source records, and match-review data stay in private
  tables with RLS on, no policies, and no anon/authenticated grants.
- Public profiles show `contact_route_exists` as a boolean. They never show
  the route value.
- Contact requests are queued as `queued_not_sent`. Nothing sends from V1.
- Claim requests stay pending for review. Nothing auto-publishes.

## Import rules

Every source needs a manifest with license or terms and contact-data basis.
The CLI refuses file imports without both. Raw rows land unchanged, normalized
records are matched deterministically first, uncertain matches go to review,
and reruns are idempotent by source record ID plus content hash.

Matching thresholds:

- Auto-merge: probability at or above 0.97. In practice this means an exact
  strong identifier, an exact profile URL with a compatible name, or an exact
  contact key with a compatible name.
- Review: 0.72 to 0.97.
- Separate: below 0.72.
- Name alone never reaches review or auto-merge.

## Existing-system mapping

| Existing surface | Talent Index link | Notes |
| --- | --- | --- |
| `artist_listings` | `talent_entities.artist_listing_id` | Claim flow should delegate to existing artist claim decisions where the entity is an artist listing. |
| `directory_listings` | `talent_entities.directory_listing_id` | Directory categories become roles or entity types only after source review. Radio, playlists, blogs, and press are not automatically talent. |
| `venues` | `talent_entities.venue_id` | Stagecraft venues are claimed/owned records. Directory venues may be unclaimed entities. |
| `artist_contacts` | No direct link in V1 | Private per-artist CRM stays private. It is not a public index source. |

## Expansion readiness

MusicBrainz pilot: import a bounded subset of core data under CC0 terms,
keep supplementary-data license boundaries separate, measure match rate
against existing entities, and do not count pilot rows toward public coverage
until canonicalized and deduplicated.

Partner feeds: labels, distributors, venues, festivals, publishers, and
management companies should supply CSV or JSON with source manifest, stable
source record IDs, entity type, name, roles, location, external identifiers,
and contact-route basis. Private contact values go to the private contact
layer only.

## Verification

```bash
npx tsx --test tests/talent-index.test.ts tests/vanity-routes.test.ts
npx tsx scripts/talent-index-import.ts --sample 1000 --dry-run
npx tsc --noEmit
```

Synthetic sample records are invented test data. They must never appear in
product UI or coverage claims.
