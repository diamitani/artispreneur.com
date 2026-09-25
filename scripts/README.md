# verify-directory.py — directory data-health tooling

Backend maintenance script for the Artispreneur directory Rolodex
(`directory_listings` in the `artispreneur` Supabase database).

## What it does

Three commands:

| Command | Purpose |
|---|---|
| `verify --limit N --offset M` | Rolling machine-verification pass. Per row: email syntax check (regex), MX record check (dnspython when installed, otherwise the row is marked `unchecked`), URL HEAD liveness (10s timeout). Writes `verification_status` (`valid` / `invalid` / `unchecked` / `bounced`) + `last_verified_at`; increments `bounce_count` on hard failures (dead MX, unreachable host). |
| `ingest <csv>` | Loads directory rows from CSV (`name, category, city, state, genre, url, contact_email, description, source`). Dedupes by `contact_email` first, then by `(lower(name), category)`. Inserts new rows / updates existing, stamped with `source`. New rows enter as `unchecked`; updates never reset an existing `verification_status`. |
| `report` | Per-category counts by `verification_status`, `% valid`, and `max(last_verified_at)`. |

Status semantics:

- **valid** — email syntax + MX ok, and URL (if present) alive.
- **invalid** — bad email syntax, or URL dead but the host responded (soft failure, e.g. 5xx).
- **bounced** — hard failure: MX lookup failed for a well-formed address, or the URL host is unreachable / DNS-dead. `bounce_count` is incremented.
- **unchecked** — nothing to check (no email and no URL), or dnspython isn't installed.

## Connection

Primary path (stdlib only): set env vars, uses the Supabase REST API with the
**service_role** key (bypasses RLS):

```bash
export SUPABASE_URL="https://<project-ref>.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"
```

Alternative: `--dsn "postgresql://..."` for a direct Postgres connection
(requires `pip install psycopg2-binary`).

`--dry-run` prints the actions `verify` would take without writing.

## Scheduling — weekly rolling verification

The table holds ~83k rows (radio ~55k + playlist ~17.6k veins incoming on top of
the 7,635 seed rows). A full pass in one cron run is possible but slow; the
script is built for **rolling weekly batches** that resume where the last run
stopped:

```cron
# Every Sunday at 3am: verify the next 5,000 rows
0 3 * * 0  cd ~/workspace/artispreneur-dot-com && \
  SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
  python3 scripts/verify-directory.py verify --limit 5000 --offset <NEXT>
```

Track the offset externally (e.g. in the cron wrapper: read the last offset from
a state file, add 5000, wrap to 0 when past the row count). At `--delay 0.2`
plus ~0.3–0.8s of network per row, a 5,000-row batch takes roughly **1–2 hours**;
a full 83k table takes ~16–30 hours of rolling weekly runs (~17 weeks at
5k/week). Speed it up with a smaller `--delay` or larger batches once the MX
resolver proves reliable.

## Note on export entitlement

Bulk CSV download/export is **not** gated in the database. Entitlement is
enforced at the API layer (`/api/directory/export`) via a Stripe check — this
script and the schema deliberately do not implement any export restriction.

## RAG (WL-5)

```bash
npm run rag:export   # rebuild content/rag/corpus.json
npm run rag:eval     # offline 10-question retrieval eval
```

See `content/rag/README.md` and `/workspace/tickets/weekend/WL-5-rag-manager.md`.
