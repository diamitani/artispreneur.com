#!/usr/bin/env python3
"""
Load the Artispreneur directory seed into Supabase.

    DATABASE_URL=postgresql://.../artispreneur python3 load_directory.py [seed.json]

Idempotent: creates a unique index on (category, lower(name), coalesce(email,''))
and uses INSERT ... ON CONFLICT DO NOTHING, so re-runs only add new rows.

Normalizes the seed's near-duplicate category labels ('Playlist'->'Playlists',
'Venue'->'Venues', 'Blog'->'Music Blogs') and splits 'City, ST' into city/state.
Playlist genre lists ("Genres: A, B, ...") are parsed into the genre text[] column.
"""
import json
import os
import re
import sys

import psycopg

SEED = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
    os.path.dirname(__file__), "..", "..", "..",
    "your_files", "artispreneur-blueprint", "seed-directory.json",
)
SEED = os.path.abspath(os.path.expanduser(SEED))
BATCH = 1000

CATEGORY_FIX = {"Playlist": "Playlists", "Venue": "Venues", "Blog": "Music Blogs"}
CITY_ST = re.compile(r"^(.+?),\s*([A-Z]{2})$")


def norm(entry):
    name = (entry.get("name") or "").strip()
    if not name:
        return None
    category = CATEGORY_FIX.get(entry.get("category"), entry.get("category") or "Uncategorized")
    city_raw = (entry.get("city") or "").strip() or None
    city, state = city_raw, None
    if city_raw:
        m = CITY_ST.match(city_raw)
        if m:
            city, state = m.group(1).strip(), m.group(2)
    email = (entry.get("contact") or "").strip().lower() or None
    url = (entry.get("url") or "").strip() or None
    if url in ("http://N/A", "https://N/A"):
        url = None
    desc = (entry.get("description") or "").strip() or None
    genre = []
    if desc and desc.startswith("Genres:"):
        genre = [g.strip() for g in desc[len("Genres:"):].split(",") if g.strip()][:20]
    return {
        "name": name,
        "category": category,
        "city": city,
        "state": state,
        "genre": genre,
        "url": url,
        "contact_email": email,
        "description": desc,
        "verified": bool(entry.get("verified")),
        "source": (entry.get("source") or "seed-directory.json"),
    }


def main():
    dsn = os.environ.get("DATABASE_URL")
    if not dsn:
        sys.exit("DATABASE_URL env var required (point at the artispreneur database)")
    with open(SEED) as f:
        rows = json.load(f)
    print(f"seed rows: {len(rows)}")

    seen, batch, inserted, skipped = set(), [], 0, 0
    with psycopg.connect(dsn) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """create unique index if not exists directory_listings_seed_uidx
                   on directory_listings (category, lower(name), coalesce(lower(contact_email), ''))"""
            )
            conn.commit()
            for e in rows:
                n = norm(e)
                if not n:
                    skipped += 1
                    continue
                key = (n["category"], n["name"].lower(), n["contact_email"] or "")
                if key in seen:
                    skipped += 1
                    continue
                seen.add(key)
                batch.append(n)
                if len(batch) >= BATCH:
                    inserted += flush(cur, batch)
                    conn.commit()
                    batch = []
                    print(f"  ...{inserted} inserted")
            if batch:
                inserted += flush(cur, batch)
                conn.commit()
    print(f"done: {inserted} inserted, {skipped} skipped (empty/dup)")


def flush(cur, batch):
    cur.executemany(
        """insert into directory_listings
           (name, category, city, state, genre, url, contact_email, description, verified, source)
           values (%(name)s, %(category)s, %(city)s, %(state)s, %(genre)s, %(url)s,
                   %(contact_email)s, %(description)s, %(verified)s, %(source)s)
           on conflict (category, lower(name), coalesce(lower(contact_email), '')) do nothing""",
        batch,
    )
    return cur.rowcount


if __name__ == "__main__":
    main()
