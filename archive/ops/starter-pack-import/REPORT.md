# Starter-Pack Contacts Import — REPORT

Generated 2026-09-23. Seed file: `seed-contacts.json`
(normalized for `supabase/seed/load_directory.py`).

## Totals

- **Final seed rows: 96,951**
- Rows parsed (stage 1, all Drive files): 364595
- Verified-leads rows added: 36048 (593 with playlist name, 35455 email-derived names)
- Duplicate rows removed (category, name, email): 267644
- Rows dropped (no usable name): 1816
- Rows with email: 82658 | with phone: 48915 | with URL: 55697
- Rows with verified=true: 80595 (all verified-leads emails + every seed row whose contact email appears in the verified-leads sheet)
- Rows with name+category but no contact info (kept): 1556
- Files parsed: 519 | files failed: 0

## Per-category row counts (final seed)

- Playlists: 41717
- Radio: 37261
- Venues: 8049
- Music Blogs: 5059
- Newspapers: 2616
- Music Podcasts: 966
- Music Reviewers: 787
- Music Magazines: 466
- Press: 30

## Files parsed vs skipped

### Skipped before download (never fetched)
- 364 `.xlsx` + 16 `.xls` skipped as same-base-name duplicates of a `.csv` in the same folder (CSV parsed instead)
- 4 Excel lock files (`~$*.xlsx`)
- 4 `.docx` files (no contact data expected)
- 328 files in `DUP1` ("Duplicate Starter Pack"): **every entry is a macOS AppleDouble `._` metadata file or `.DS_Store` — zero real data files**
- 11 stray `._*` AppleDouble / `.DS_Store` files in other trees
- `DUP2/Venues copy/` (2 files): byte-identical duplicates of `DUP2/Venues/` (same sizes, same content) — not parsed
- `Venues in the US.zip`: downloaded via `acknowledgeAbuse=true` (Google flagged it as abusive; it is a benign zip of the same two Venues xlsx files). Its contents parsed as category "Venues"; `__MACOSX` entries ignored

### Failed at parse time

None.

## Data-quality notes

- **Column schemas vary per file.** Header mapping is keyword-based (name/title/outlet/company, email, phone, city/state, url/website/link, description/notes). In several directory exports a bare `name` column holds a lookup value (the country name), so `company`/`outlet name` etc. take priority over bare `name`.
- **`.xls` files are genuine OLE2 workbooks** (created 2020); xlrd needs `ignore_workbook_corruption=True` to read them.
- **Playlist files** carry Curator Contact / Genres / Followers columns; Genres are folded into the description as `Genres: a, b` so the loader can parse them into the `genre` array. Curator name → description ("Curator: X").
- **Radio files** (Cision-style exports, one CSV per US state) include contact first/last name, title, station format, call letters, and audience — folded into the description; listing name is the outlet name.
- **Venue xlsx files** (2018 VENUES, Venue Directory) parsed from `DUP2/Venues/`; the zip and the "Venues copy" folder contained the same two files.
- **artispreneur verified leads**: `Master_Playlist_Contacts_Verified.xlsx` is a native xlsx upload (not a Google Sheet), so `files get` was used, not export. Only the `Verified (Valid)` sheet was parsed (36,048 rows); `Not Verified` (1,333 rows) intentionally excluded. Rows are email-only records: 593 carry a playlist name; the rest use the email local-part as the listing name (source-derived, not invented) with `verified: true`, category `Playlists`, source `artispreneur verified leads`.
- **"All" folders**: none found in the manifest; no `verified: true` was applied from that rule.
- **No contact info invented**: emails validated with a basic regex, phones kept only if 7+ digits, `N/A`/`-`/`none` values dropped. Rows with a usable name but no contact info are kept with empty contact fields.
- **Dedupe** on (category, lower(name), lower(email)) — applied across all sources, so ASP1/ASP2/TASP/DUP2 copies of the same directory collapse to one row.

## Verified rows per category

- Playlists: 37703 of 41717 verified

- Radio: 34759 of 37261 verified

- Venues: 0 of 8049 verified

- Music Blogs: 4328 of 5059 verified

- Newspapers: 2550 of 2616 verified

- Music Podcasts: 310 of 966 verified

- Music Reviewers: 467 of 787 verified

- Music Magazines: 448 of 466 verified

- Press: 30 of 30 verified
