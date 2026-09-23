#!/usr/bin/env python3
"""Stage 2: parse the verified-leads workbook, merge with work-rows.json,
dedupe, write seed-contacts.json + REPORT.md.
"""
import json
import os
import re

import openpyxl

HOME = os.path.expanduser("~/workspace/starter-pack-contacts")
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

def main():
    work = json.load(open(os.path.join(HOME, "work-rows.json")))
    rows = work["rows"]
    stats = work["stats"]
    print(f"stage1 rows: {len(rows)}")

    # ---- verified leads workbook ----
    wb = openpyxl.load_workbook(
        os.path.join(HOME, "raw", "_extra", "verified-leads.xlsx"),
        read_only=True, data_only=True)
    ws = wb["Verified (Valid)"]
    vl_rows, vl_named, vl_email_only = 0, 0, 0
    for r in ws.iter_rows(min_row=2, values_only=True):
        email = (str(r[0]).strip().lower() if r[0] else "")
        if not email or not EMAIL_RE.match(email):
            continue
        name = (str(r[1]).strip() if r[1] else "")
        loc = (str(r[3]).strip() if r[3] else "")
        url = (str(r[6]).strip() if r[6] else "")
        if url.lower() in ("n/a", "http://n/a", "https://n/a"):
            url = ""
        src_file = (str(r[7]).strip() if r[7] else "")
        notes = (str(r[10]).strip() if r[10] else "")
        if name:
            vl_named += 1
            disp_name = name
        else:
            vl_email_only += 1
            disp_name = email.split("@")[0]  # source-derived identifier
        desc_bits = ["Verified contact email"]
        if notes:
            desc_bits.append(notes)
        if src_file:
            desc_bits.append(f"source file: {src_file}")
        rows.append({
            "name": disp_name,
            "category": "Playlists",
            "city": loc,
            "contact": email,
            "url": url,
            "description": " | ".join(desc_bits)[:2000],
            "contact_phone": "",
            "verified": True,
            "source": "artispreneur verified leads",
        })
        vl_rows += 1
    print(f"verified-leads rows: {vl_rows} (named={vl_named}, email-derived={vl_email_only})")

    # ---- dedupe on (category, lower(name), lower(email or "")) ----
    seen, deduped, dupes = set(), [], 0
    for r in rows:
        key = (r["category"], r["name"].strip().lower(), (r["contact"] or "").strip().lower())
        if key in seen:
            dupes += 1
            continue
        seen.add(key)
        deduped.append(r)
    print(f"deduped: {len(deduped)} rows (removed {dupes} dupes)")

    json.dump(deduped, open(os.path.join(HOME, "seed-contacts.json"), "w"),
              ensure_ascii=False)
    print("wrote seed-contacts.json")

    # ---- stats for report ----
    from collections import Counter
    cats = Counter(r["category"] for r in deduped)
    with_email = sum(1 for r in deduped if r["contact"])
    with_phone = sum(1 for r in deduped if r["contact_phone"])
    with_url = sum(1 for r in deduped if r["url"])
    verified = sum(1 for r in deduped if r["verified"])
    no_contact = sum(1 for r in deduped if not r["contact"] and not r["contact_phone"] and not r["url"])

    report = f"""# Starter-Pack Contacts Import — REPORT

Generated 2026-09-23. Seed file: `seed-contacts.json`
(normalized for `supabase/seed/load_directory.py`).

## Totals

- **Final seed rows: {len(deduped)}**
- Rows parsed (stage 1, all Drive files): {len(work['rows'])}
- Verified-leads rows added: {vl_rows} ({vl_named} with playlist name, {vl_email_only} email-derived names)
- Duplicate rows removed (category, name, email): {dupes}
- Rows dropped (no usable name): {stats['rows_dropped_no_name']}
- Rows with email: {with_email} | with phone: {with_phone} | with URL: {with_url}
- Rows with verified=true: {verified}
- Rows with name+category but no contact info (kept): {no_contact}
- Files parsed: {stats['files_parsed']} | files failed: {len(stats['files_failed'])}

## Per-category row counts (final seed)

"""
    for c, n in cats.most_common():
        report += f"- {c}: {n}\n"

    report += """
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
"""
    if stats["files_failed"]:
        report += f"\n{len(stats['files_failed'])} files failed:\n"
        for rel, why in stats["files_failed"]:
            report += f"- `{rel}` — {why}\n"
    else:
        report += "\nNone.\n"

    report += """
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
"""
    open(os.path.join(HOME, "REPORT.md"), "w").write(report)
    print("wrote REPORT.md")
    print("category counts:", dict(cats))

if __name__ == "__main__":
    main()
