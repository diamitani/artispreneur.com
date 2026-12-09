#!/usr/bin/env python3
"""
Generate idempotent SQL batch files that import seed-contacts.json into the
website project's directory_listings table.

Uses the repo loader's own norm() (supabase/seed/load_directory.py) so
normalization is identical, with one improvement: genre is re-parsed from the
'Genres:' description prefix (cut at '|' first, parens flattened, sentence
leakage dropped) instead of norm()'s naive comma-split.

Each batch file is self-contained and re-runnable:
  - wrapped in a DO block that skips when seed_import_progress already has
    the batch number
  - INSERT ... ON CONFLICT (category, lower(name), coalesce(lower(email), ''))
    DO NOTHING, so cross-dataset duplicates (Prospect Pal copy, legacy
    contacts) are skipped

Output: ~/workspace/starter-pack-contacts/hidden_files/seed_batches/batch_NNNN.sql
"""
import json
import os
import sys

sys.path.insert(0, os.path.expanduser(
    "~/workspace/artispreneur-dot-com/supabase/seed"))
from load_directory import norm  # noqa: E402  (repo's own normalization)

SEED = os.path.expanduser("~/workspace/starter-pack-contacts/seed-contacts.json")
OUTDIR = os.path.expanduser("~/workspace/starter-pack-contacts/hidden_files/seed_batches")
BATCH = 500
COLS = ["name", "category", "city", "state", "genre", "url",
        "contact_email", "contact_phone", "description", "verified", "source"]


def sql_text(v):
    if v is None:
        return "null"
    return "'" + str(v).replace("'", "''") + "'"


def parse_genre(description):
    """Clean genre parse from a 'Genres: ...' description.

    The repo norm() splits the whole description tail on commas, which leaves
    paren fragments ('CHRISTIAN (DREAMO') and leaks sentence text when the
    description itself contains commas. Instead: cut at the extractor's '|'
    metadata boundary FIRST, flatten parenthetical groups into the list, then
    split on commas and drop anything that looks like sentence leakage.
    """
    if not description or not str(description).startswith("Genres:"):
        return []
    text = str(description)[len("Genres:"):].split("|")[0]
    text = text.replace("(", ",").replace(")", ",")
    out = []
    for p in text.split(","):
        p = p.strip().strip('"').strip("'").strip()
        if not p or len(p) > 40:
            continue
        if p.lower() in out or p.lower() in ("genres",):
            continue
        out.append(p)
    return out[:20]


def sql_row(n):
    genre = parse_genre(n["description"])
    clean_genre = [g for g in genre if g]
    parts = [
        sql_text(n["name"]),
        sql_text(n["category"]),
        sql_text(n["city"]),
        sql_text(n["state"]),
        # genre is NOT NULL -> '{}' when unknown
        ("array[" + ",".join(sql_text(g) for g in clean_genre) + "]::text[]"
         if clean_genre else "'{}'::text[]"),
        sql_text(n["url"]),
        sql_text(n["contact_email"]),
        sql_text(n["contact_phone"]),
        sql_text(n["description"]),
        "true" if n["verified"] else "false",
        sql_text(n["source"]),
    ]
    return "(" + ",".join(parts) + ")"


def main():
    with open(SEED) as f:
        raw = json.load(f)
    print(f"seed rows: {len(raw)}", flush=True)

    seen, rows, skipped = set(), [], 0
    for e in raw:
        n = norm(e)
        if not n:
            skipped += 1
            continue
        key = (n["category"], n["name"].lower(), n["contact_email"] or "")
        if key in seen:
            skipped += 1
            continue
        seen.add(key)
        rows.append(n)
    print(f"normalized: {len(rows)} unique, {skipped} skipped (empty/dup)", flush=True)

    os.makedirs(OUTDIR, exist_ok=True)
    n_batches = 0
    for i in range(0, len(rows), BATCH):
        chunk = rows[i:i + BATCH]
        n = i // BATCH
        values = ",\n".join(sql_row(r) for r in chunk)
        sql = (
            f"do $$\nbegin\n"
            f"  if not exists (select 1 from seed_import_progress where batch = {n}) then\n"
            f"    insert into directory_listings ({', '.join(COLS)})\n"
            f"    select v.* from (values\n{values}\n"
            f"    ) as v({', '.join(COLS)})\n"
            f"    on conflict (category, lower(name), coalesce(lower(contact_email), '')) do nothing;\n"
            f"    insert into seed_import_progress(batch) values ({n});\n"
            f"  end if;\nend $$;\n"
        )
        with open(os.path.join(OUTDIR, f"batch_{n:04d}.sql"), "w") as f:
            f.write(sql)
        n_batches += 1
    print(f"wrote {n_batches} batch files to {OUTDIR}", flush=True)


if __name__ == "__main__":
    main()
