#!/usr/bin/env python3
"""
Load the Artispreneur directory seed into Supabase.

    DATABASE_URL=postgresql://.../artispreneur python3 load_directory.py [seed.json]

Idempotent: creates a unique index on (category, lower(name), coalesce(email,''))
and uses INSERT ... ON CONFLICT DO NOTHING, so re-runs only add new rows.

Normalizes the seed's near-duplicate category labels ('Playlist'->'Playlists',
'Venue'->'Venues', 'Blog'->'Music Blogs') and splits 'City, ST' into city/state.
Playlist genre lists ("Genres: A, B, ...") are parsed into the genre text[] column.
Listing names are scrubbed for phone numbers glued onto them
(e.g. "Adam Gillham | 0208 294 2333"): the number is stripped from the public
name and stored in contact_phone (tier-gated) instead of leaking to
anonymous visitors through the name field.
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

# Trailing phone number glued onto a listing name, e.g.
#   "Adam Gillham | 0208 294 2333", "Jane Doe - +1 (555) 123-4567",
#   "Studio X (020) 7946 0958". Requires a 7+ digit run so short numeric
# names ("Studio 54", "The 1975", "Channel 4") are never touched.
PHONE_SUFFIX = re.compile(
    r"""
    \s*                          # whitespace before the number
    (?:[\|\-–—/:·•]\s*)?         # optional separator: "|" or "-"
    \(?\+?\d[\d\s().\-]{5,}\d\)?  # phone-ish digit run (7+ digits)
    \s*$
    """,
    re.VERBOSE,
)


def scrub_name(name):
    """Strip phone numbers glued onto listing names (PII leak: names render
    for anonymous visitors). Returns (clean_name, extracted_phone | None)."""
    clean = name.strip()
    phone = None
    for _ in range(2):  # at most two stacked suffixes
        m = PHONE_SUFFIX.search(clean)
        if not m:
            break
        digits = re.sub(r"\D", "", m.group(0))
        if digits:
            phone = digits
        clean = clean[: m.start()].rstrip(" |-–—/:·•").strip()
    clean = re.sub(r"\s+", " ", clean)
    if not clean:  # name was nothing but a phone number — keep it, don't nuke
        return name.strip(), None
    return clean, phone


def norm(entry):
    raw_name = (entry.get("name") or "").strip()
    if not raw_name:
        return None
    name, extracted_phone = scrub_name(raw_name)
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
    contact_phone = (entry.get("contact_phone") or "").strip() or extracted_phone
    return {
        "name": name,
        "category": category,
        "city": city,
        "state": state,
        "genre": genre,
        "url": url,
        "contact_email": email,
        "contact_phone": contact_phone,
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
           (name, category, city, state, genre, url, contact_email, contact_phone,
            description, verified, source)
           values (%(name)s, %(category)s, %(city)s, %(state)s, %(genre)s, %(url)s,
                   %(contact_email)s, %(contact_phone)s, %(description)s,
                   %(verified)s, %(source)s)
           on conflict (category, lower(name), coalesce(lower(contact_email), '')) do nothing""",
        batch,
    )
    return cur.rowcount


if __name__ == "__main__":
    main()
