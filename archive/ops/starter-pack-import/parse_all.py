#!/usr/bin/env python3
"""Parse all downloaded starter-pack contact directories into seed-contact rows.

Outputs intermediate rows (pre-dedup) to rows.json; the caller builds the final
seed-contacts.json after the verified-leads workbook is parsed separately.
"""
import csv
import json
import os
import re
import sys

import openpyxl
import xlrd

RAW = os.path.expanduser("~/workspace/starter-pack-contacts/raw")
OUT = os.path.expanduser("~/workspace/starter-pack-contacts/work-rows.json")

CAT_FIX = {
    " Music Blogs": "Music Blogs",
    "MUSIC REVIEWERS": "Music Reviewers",
    "Venues copy": "Venues",
    "Music Magazines": "Music Magazines",
}
KNOWN_CATS = {"Playlists", "Radio", "Press", "Music Podcasts", "Music Magazines",
              "Music Blogs", "Venues", "Newspapers", "Music Reviewers"}

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
NA = {"n/a", "na", "-", "none", "null", "nil", "#n/a", "tbd", "?"}

def clean(v):
    if v is None:
        return ""
    v = str(v).strip()
    if not v or v.lower() in NA or v.lower() in ("http://n/a", "https://n/a"):
        return ""
    return re.sub(r"\s+", " ", v)

def clean_email(v):
    v = clean(v)
    if not v or not EMAIL_RE.match(v):
        return ""
    return v.lower()

def clean_phone(v):
    v = clean(v)
    if not v:
        return ""
    digits = re.sub(r"\D", "", v)
    if len(digits) < 7:
        return ""
    return v

def clean_url(v):
    v = clean(v)
    if not v or v.lower().startswith(("http://n/a", "https://n/a")):
        return ""
    return v

def norm_cat(second):
    c = CAT_FIX.get(second, second)
    if c not in KNOWN_CATS:
        c = c.strip()
    return c

def pick(cols, keys):
    """cols: list of normalized header names. Return first col matching keys
    (exact match, then endswith, then substring), or None."""
    for k in keys:
        for c in cols:
            if c == k:
                return c
    for k in keys:
        for c in cols:
            if c.endswith(" " + k) or c.endswith(k) and c != k:
                return c
    for k in keys:
        for c in cols:
            if k in c:
                return c
    return None

NAME_KEYS = ["outlet name", "media outlet", "playlist name", "company",
             "venue name", "blog name", "podcast name", "station name",
             "show name", "publication name", "program name", "outlet",
             "publication", "station", "program", "blog", "podcast", "venue",
             "show", "title", "name"]
# NOTE: bare "name" and "title" are last resort — in several directory exports
# they hold lookup values (e.g. the country name) or contact job titles,
# not the listing's own name.
EMAIL_KEYS = ["e-mail", "email"]
PHONE_KEYS = ["phone number", "phone", "mobile", "telephone", "tel"]
URL_KEYS = ["website", "url", "link"]

def roles_of(headers):
    norm = [(h, h.strip().lower()) for h in headers if h and h.strip()]
    cols = [n for _, n in norm]
    def orig(n):
        for h, ln in norm:
            if ln == n:
                return h
        return None
    email = pick(cols, EMAIL_KEYS)
    phone = pick(cols, PHONE_KEYS)
    if phone and "fax" in phone:
        phone = None
    return {"name": orig(pick(cols, NAME_KEYS)),
            "email": orig(email),
            "phone": orig(phone),
            "url": orig(pick(cols, URL_KEYS)),
            "desc": orig(pick(cols, ["description", "notes", "bio", "profile"])),
            "city": orig(pick(cols, ["contact city", "outlet city", "city", "location"])),
            "state": orig(pick(cols, ["contact state", "outlet state", "state"]))}

def city_val(row, roles, headers):
    c = clean(row.get(roles["city"], "")) if roles["city"] else ""
    s = clean(row.get(roles["state"], "")) if roles["state"] else ""
    if c and s and re.fullmatch(r"[A-Z]{2}", s) and "," not in c:
        return f"{c}, {s}"
    return c

def build_row(raw, roles, headers, category, source, verified=False, extra_desc=None):
    name = clean(raw.get(roles["name"], "")) if roles["name"] else ""
    if not name:
        return None
    contact = clean_email(raw.get(roles["email"], "")) if roles["email"] else ""
    url = clean_url(raw.get(roles["url"], "")) if roles["url"] else ""
    phone = clean_phone(raw.get(roles["phone"], "")) if roles["phone"] else ""
    city = city_val(raw, roles, headers)
    desc = clean(raw.get(roles["desc"], "")) if roles["desc"] else ""
    parts = []
    if extra_desc:
        parts.append(extra_desc)
    if desc:
        parts.append(desc)
    return {
        "name": name, "category": category, "city": city, "contact": contact,
        "url": url, "description": " | ".join(parts)[:2000],
        "contact_phone": phone, "verified": verified, "source": source,
    }

def iter_csv_rows(path):
    with open(path, "r", encoding="utf-8-sig", errors="replace") as f:
        sample = f.read(8192)
        f.seek(0)
        try:
            dialect = csv.Sniffer().sniff(sample, delimiters=",\t;|")
        except Exception:
            dialect = csv.excel
        reader = csv.reader(f, dialect)
        headers = [h.strip() for h in next(reader, [])]
        headers = [h.lstrip("\ufeff") for h in headers]
        for r in reader:
            if not any((c or "").strip() for c in r):
                continue
            yield {headers[i]: (r[i] if i < len(r) else "") for i in range(len(headers))}

def iter_xlsx_rows(path):
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    ws = wb[wb.sheetnames[0]]
    it = ws.iter_rows(values_only=True)
    headers = [("" if h is None else str(h)).strip().lstrip("\ufeff") for h in next(it, [])]
    for r in it:
        vals = [("" if v is None else str(v)) for v in r]
        if not any(v.strip() for v in vals):
            continue
        yield {headers[i]: (vals[i] if i < len(vals) else "") for i in range(len(headers))}

def iter_xls_rows(path):
    book = xlrd.open_workbook(path, ignore_workbook_corruption=True)
    sh = book.sheet_by_index(0)
    headers = [("" if sh.cell_value(0, c) is None else str(sh.cell_value(0, c))).strip().lstrip("\ufeff")
               for c in range(sh.ncols)]
    for r in range(1, sh.nrows):
        vals = [str(sh.cell_value(r, c)) for c in range(sh.ncols)]
        if not any(v.strip() for v in vals):
            continue
        yield {headers[i]: vals[i] for i in range(len(headers))}

PLAYLIST_EXTRA = {"genres": "genres", "curator contact": "curator contact",
                  "followers": "followers"}

def parse_playlist(raw, roles, headers, category, source):
    extra = []
    g = clean(raw.get(PLAYLIST_EXTRA["genres"], "") or
              next((raw[h] for h in headers if h.strip().lower() == "genres"), ""))
    if g and not g.lower().startswith("genres:"):
        extra.append("Genres: " + g)
    elif g:
        extra.append(g)
    cc = clean(next((raw[h] for h in headers
                     if h.strip().lower() in ("curator contact",)), ""))
    if cc:
        extra.append("Curator: " + cc)
    fol = clean(next((raw[h] for h in headers
                      if h.strip().lower() == "followers"), ""))
    if fol and re.fullmatch(r"[\d,.\s]+", fol):
        extra.append(fol.replace(",", "").strip() + " followers")
    return build_row(raw, roles, headers, category, source,
                     extra_desc=" | ".join(extra) if extra else None)

def parse_radio(raw, roles, headers, category, source):
    extra = []
    first = clean(next((raw[h] for h in headers if h.strip().lower() == "contact first name"), ""))
    last = clean(next((raw[h] for h in headers if h.strip().lower() == "contact last name"), ""))
    title = clean(next((raw[h] for h in headers if h.strip().lower() == "contact title"), ""))
    who = " ".join(x for x in (first, last) if x)
    if who or title:
        extra.append("Contact: " + ", ".join(x for x in (who, title) if x))
    fmt = clean(next((raw[h] for h in headers if h.strip().lower() == "outlet station format"), ""))
    if fmt:
        extra.append("Format: " + fmt)
    call = clean(next((raw[h] for h in headers if h.strip().lower() == "outlet call letters"), ""))
    if call:
        extra.append("Call letters: " + call)
    aud = clean(next((raw[h] for h in headers if h.strip().lower() == "outlet circulation audience"), ""))
    if aud and aud != "0":
        extra.append("Audience: " + aud)
    return build_row(raw, roles, headers, category, source,
                     extra_desc=" | ".join(extra) if extra else None)

def category_from_path(rel):
    parts = rel.replace("\\", "/").split("/")
    if parts[0] == "venues-us-zip":
        return "Venues"
    return norm_cat(parts[1]) if len(parts) > 1 else "Uncategorized"

def source_from_path(rel):
    rel2 = rel.replace("\\", "/")
    if rel2.startswith("venues-us-zip/"):
        return "DUP2/Venues in the US.zip: " + rel2[len("venues-us-zip/"):]
    return rel2

def main():
    plan = json.load(open(os.path.join(RAW, "download_plan.json")))
    # add zip contents as synthetic entries
    zipdir = os.path.join(RAW, "venues-us-zip")
    for root, dirs, files in os.walk(zipdir):
        if "__MACOSX" in root:
            continue
        for fn in files:
            if fn.startswith("._") or os.path.splitext(fn)[1].lower() not in (".csv", ".xlsx", ".xls"):
                continue
            full = os.path.join(root, fn)
            rel = "venues-us-zip/" + os.path.relpath(full, zipdir).replace(os.sep, "/")
            plan = plan + [{"path": rel, "id": "zip"}]
    rows, stats = [], {"files_parsed": 0, "files_failed": [],
                         "rows_dropped_no_name": 0, "drops_by_file": {}}
    cat_counts = {}
    for p in plan:
        rel = p["path"]
        fpath = os.path.join(RAW, rel)
        if not os.path.exists(fpath) or os.path.getsize(fpath) == 0:
            stats["files_failed"].append((rel, "missing"))
            continue
        cat = category_from_path(rel)
        src = source_from_path(rel)
        verified = any(seg.strip().lower() == "all" for seg in rel.split("/")[:-1])
        ext = os.path.splitext(rel)[1].lower()
        try:
            if ext == ".csv":
                it = iter_csv_rows(fpath)
            elif ext == ".xlsx":
                it = iter_xlsx_rows(fpath)
            elif ext == ".xls":
                it = iter_xls_rows(fpath)
            else:
                stats["files_failed"].append((rel, "bad-ext"))
                continue
            it = iter(it)
            first = next(it, None)
            if first is None:
                stats["files_failed"].append((rel, "empty"))
                continue
            headers = list(first.keys())
            if not headers or not any(h.strip() for h in headers):
                stats["files_failed"].append((rel, "no-headers"))
                continue
            roles = roles_of(headers)
            n = 0
            def gen():
                yield first
                yield from it
            for raw in gen():
                r = parse_radio(raw, roles, headers, cat, src) if cat == "Radio" \
                    else parse_playlist(raw, roles, headers, cat, src) if cat == "Playlists" \
                    else build_row(raw, roles, headers, cat, src, verified=verified)
                if r is None:
                    stats["rows_dropped_no_name"] += 1
                    stats["drops_by_file"][rel] = stats["drops_by_file"].get(rel, 0) + 1
                    continue
                rows.append(r)
                n += 1
            stats["files_parsed"] += 1
            cat_counts[cat] = cat_counts.get(cat, 0) + n
        except Exception as e:  # noqa: BLE001
            stats["files_failed"].append((rel, f"{type(e).__name__}: {e}"))
    json.dump({"rows": rows, "stats": stats, "cat_counts_pre_dedup": cat_counts},
              open(OUT, "w"), ensure_ascii=False)
    print(f"files_parsed={stats['files_parsed']} files_failed={len(stats['files_failed'])} "
          f"rows={len(rows)} dropped_no_name={stats['rows_dropped_no_name']}")
    print("pre-dedup cat counts:", cat_counts)
    for rel, why in stats["files_failed"][:30]:
        print("FAILED:", rel, "->", why)

if __name__ == "__main__":
    main()
