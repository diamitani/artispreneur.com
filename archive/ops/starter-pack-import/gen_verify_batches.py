#!/usr/bin/env python3
"""
Generate UPDATE migrations that promote verified=true from the seed data
onto existing directory_listings rows that were skipped as dupes.

Reads seed-contacts.json, takes rows with verified=true, and emits
UPDATE ... FROM (VALUES ...) migrations in 5,000-row chunks (~1MB each).
Idempotent: only touches rows where verified is currently false.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.expanduser("~/workspace/artispreneur-dot-com/supabase/seed"))
from load_directory import norm  # same normalization the seed batches used

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "hidden_files", "verify_batches")
os.makedirs(OUT, exist_ok=True)

CHUNK = 5000


def sql_text(s):
    if s is None:
        return "null"
    return "'" + str(s).replace("'", "''") + "'"


def main():
    rows = json.load(open(os.path.join(BASE, "seed-contacts.json")))
    verified = [r for r in rows if r.get("verified")]
    print(f"seed rows: {len(rows)}, verified: {len(verified)}", flush=True)

    # dedupe keys within the seed itself (keep first), using the SAME
    # normalization the seed INSERT batches used
    seen = set()
    uniq = []
    for r in verified:
        n = norm(r)
        if not n.get("name"):
            continue
        k = (n["category"], n["name"].lower(),
             (n.get("contact_email") or "").lower())
        if k not in seen:
            seen.add(k)
            uniq.append(n)
    print(f"unique verified keys: {len(uniq)}", flush=True)

    for i in range(0, len(uniq), CHUNK):
        chunk = uniq[i:i + CHUNK]
        vals = ",\n".join(
            f"({sql_text(r['category'])},{sql_text(r['name'])},"
            f"{sql_text(r.get('contact_email') or '')})"
            for r in chunk)
        sql = (
            "update directory_listings d set verified = true\n"
            "from (values\n" + vals + "\n"
            ") v(category, name, email)\n"
            "where d.category = v.category\n"
            "  and lower(d.name) = lower(v.name)\n"
            "  and coalesce(lower(d.contact_email),'') = coalesce(lower(v.email),'')\n"
            "  and d.verified = false;\n"
        )
        fn = os.path.join(OUT, f"verify_{i // CHUNK:04d}.sql")
        open(fn, "w").write(sql)
    print(f"wrote {len(uniq) // CHUNK + 1} files to {OUT}", flush=True)


if __name__ == "__main__":
    main()
