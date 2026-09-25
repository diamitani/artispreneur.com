# Directory Data — Import & Access Schema

The user's existing directory CSVs (music blogs by genre, magazines,
podcasts by genre, venues/newspapers/reviewers) should be imported into
Supabase, not shipped as raw files inside agent context.

## Recommended Supabase table: `directory_contacts`
| Column | Type | Notes |
|---|---|---|
| id | uuid | primary key |
| channel | text | blog / magazine / podcast / venue / newspaper / reviewer |
| name | text | outlet or venue name |
| genre_tags | text[] | normalized genre taxonomy, e.g. alt-indie rock, hip-hop/rap, EDM, pop, R&B/soul, country, blues, funk/jazz, reggae, americana/roots/folk, hard rock |
| contact | text | email or submission link |
| market | text | city/region, primarily for venues |
| source_file | text | originating CSV, for audit trail |
| last_verified_at | timestamptz | for data-freshness tracking |

## Genre taxonomy (from source CSVs)
All Genres, Alt/Indie Rock, Americana/Roots/Folk, Blues, Country, EDM,
Entertainment Outlets, Funk/Jazz, Hard Rock, Hip-Hop/Rap, Pop, R&B/Soul,
Reggae — plus podcast categories: Acoustic, Alternative, Americana/Alt
Country, Classical, World.

## Access rule
Only the `directory-search` Skill queries this table, scoped by
`channel` + `genre_tags` (+ `market`), returning a bounded `limit` of rows.
No agent should request or receive the full table in one call.

## Migration note
Master list and per-genre CSV/XLSX files can be bulk-imported once via a
Supabase SQL `COPY`/CSV import or a Make.com scenario that reads each file
and upserts rows into `directory_contacts`, tagging `source_file` for
traceability.
