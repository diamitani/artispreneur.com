# Directory v2 unique swap (2026-09-26)

Production Supabase project `nzkhlyqikntykqnlerkj` (`directory_listings`):

| Table | Rows |
|-------|-----:|
| `directory_listings` (live) | **53,612** unique |
| `directory_listings_backup_20260926` | 145,330 (pre-swap inflated set) |

Marketing counts in `lib/directory-stats.ts` already match **53,612**.

Swap was founder-approved: rename/backup, then promote staging. Views/RLS/indexes restored. Do not drop the backup until the rollback window closes.
