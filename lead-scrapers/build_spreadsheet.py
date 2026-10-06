"""Combine everything the scrapers found into ONE spreadsheet: output/artispreneur_target_list.xlsx

    python build_spreadsheet.py

Sheets: Summary | Facebook Groups | Artists (Master) | Instagram | SoundCloud | Group Leads
The master sheet merges people found on several platforms (same email, or a SoundCloud bio that
links to an Instagram handle) into one row, and tells you how each person can be reached.
"""
import csv
from collections import Counter

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

from common import OUTPUT_DIR, now

HEADER_FILL = PatternFill("solid", fgColor="1F2937")
HEADER_FONT = Font(bold=True, color="FFFFFF")
LINK_FONT = Font(color="1D4ED8", underline="single")


def read(name):
    path = OUTPUT_DIR / f"{name}.csv"
    if not path.exists():
        return []
    with path.open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def to_int(v):
    try:
        return int(float(v))
    except (TypeError, ValueError):
        return None


def write_sheet(wb, title, columns, rows, widths=None, link_cols=(), int_cols=()):
    """columns: list of (header, key)."""
    ws = wb.create_sheet(title)
    ws.append([h for h, _ in columns])
    for c in ws[1]:
        c.fill, c.font, c.alignment = HEADER_FILL, HEADER_FONT, Alignment(vertical="center")
    for r in rows:
        ws.append([to_int(r.get(k)) if k in int_cols else r.get(k, "") for _, k in columns])
    keys = [k for _, k in columns]
    for col_idx, k in enumerate(keys, 1):
        letter = get_column_letter(col_idx)
        ws.column_dimensions[letter].width = (widths or {}).get(k, 22)
        if k in link_cols:
            for cell in ws[letter][1:]:
                if cell.value:
                    cell.hyperlink, cell.font = cell.value, LINK_FONT
        if k in int_cols:
            for cell in ws[letter][1:]:
                cell.number_format = "#,##0"
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = ws.dimensions
    return ws


def build_master(ig_rows, sc_rows):
    people, by_email, by_ig = {}, {}, {}

    def person_for(email, ig_handle):
        key = by_ig.get(ig_handle.lower()) if ig_handle else None
        key = key or (by_email.get(email) if email else None)
        if key is None:
            key = len(people)
            people[key] = {"sources": set(), "name": "", "email": "", "instagram": "", "instagram_dm_link": "",
                           "soundcloud": "", "website": "", "location": "", "followers": 0, "bio": "", "first_seen": ""}
        if email:
            by_email.setdefault(email, key)
        if ig_handle:
            by_ig.setdefault(ig_handle.lower(), key)
        return people[key]

    def merge(p, source, r, ig_handle):
        p["sources"].add(source)
        for field, val in (("name", r.get("name")), ("email", r.get("email")), ("website", r.get("website")),
                           ("location", r.get("location")), ("bio", r.get("bio")), ("first_seen", r.get("first_seen"))):
            if val and not p[field]:
                p[field] = val
        if ig_handle and not p["instagram"]:
            p["instagram"], p["instagram_dm_link"] = ig_handle, f"https://ig.me/m/{ig_handle}"
        p["followers"] = max(p["followers"], to_int(r.get("followers")) or 0)

    for r in ig_rows:
        merge(person_for(r["email"], r["handle"]), "Instagram", r, r["handle"])
    for r in sc_rows:
        p = person_for(r["email"], r.get("instagram_handle", ""))
        merge(p, "SoundCloud", r, r.get("instagram_handle", ""))
        p["soundcloud"] = p["soundcloud"] or r["profile_url"]

    out = []
    for p in people.values():
        has_email, has_dm = bool(p["email"]), bool(p["instagram_dm_link"] or p["soundcloud"])
        p["reachable_via"] = ("Email + DM" if has_email and has_dm else "Email only" if has_email
                              else "DM only" if has_dm else "None")
        p["sources"] = " + ".join(sorted(p["sources"]))
        p["followers"] = p["followers"] or ""
        out.append(p)
    out.sort(key=lambda p: (p["reachable_via"] != "Email + DM", p["reachable_via"] != "Email only", -(to_int(p["followers"]) or 0)))
    return out


def main():
    groups, leads = read("facebook_groups"), read("facebook_group_leads")
    ig_rows, sc_rows = read("instagram_artists"), read("soundcloud_artists")
    master = build_master(ig_rows, sc_rows)
    groups.sort(key=lambda g: (-(to_int(g["members"]) or 0), g["status"] != "home", g["name"].lower()))

    wb = Workbook()
    ws = wb.active
    ws.title = "Summary"
    n_members = sum(to_int(g["members"]) or 0 for g in groups)
    lines = [
        ("Artispreneur target list", ""), ("Built", now()), ("", ""),
        ("FACEBOOK GROUPS", ""),
        ("Groups found", len(groups)),
        ("  with a verified name (home page seen)", sum(1 for g in groups if g["status"] == "home")),
        ("  URL only, name still unknown", sum(1 for g in groups if g["status"] == "needs_name")),
        ("  with a member count", sum(1 for g in groups if g["members"])),
        ("  combined members (where known)", n_members),
        ("Group names seen in sidebars, not yet resolved", sum(1 for l in leads if not l.get("resolved"))),
        ("", ""), ("ARTISTS", ""),
        ("Unique artists (master sheet)", len(master)),
        ("  with an email", sum(1 for p in master if p["email"])),
        ("  with a DM link (Instagram DM or SoundCloud profile)", sum(1 for p in master if p["instagram_dm_link"] or p["soundcloud"])),
        ("  email AND DM link", sum(1 for p in master if p["reachable_via"] == "Email + DM")),
        ("Instagram profiles", len(ig_rows)), ("SoundCloud profiles", len(sc_rows)),
        ("", ""), ("GROUPS BY CATEGORY", ""),
    ]
    for cat, n in Counter(g["category"] or "Uncategorised" for g in groups).most_common():
        lines.append((f"  {cat}", n))
    for a, b in lines:
        ws.append([a, b])
        if a and not b and not a.startswith(" ") and a != "Artispreneur target list":
            ws.cell(ws.max_row, 1).font = Font(bold=True)
    ws["A1"].font = Font(bold=True, size=14)
    ws.column_dimensions["A"].width = 58
    ws.column_dimensions["B"].width = 16
    for row in ws.iter_rows(min_col=2, max_col=2):
        for c in row:
            c.number_format = "#,##0"
            c.alignment = Alignment(horizontal="right")

    write_sheet(wb, "Facebook Groups", [
        ("Group name", "name"), ("URL", "url"), ("Description", "description"), ("Members", "members"),
        ("Category", "category"), ("Location", "location"), ("Privacy", "privacy"), ("Name status", "status"),
        ("Context (post title if name unknown)", "sample_post_title"), ("Found via", "source_query"), ("First seen", "first_seen"),
    ], groups, widths={"name": 38, "url": 46, "description": 70, "sample_post_title": 50, "source_query": 40, "members": 12},
        link_cols=("url",), int_cols=("members",))

    write_sheet(wb, "Artists (Master)", [
        ("Name", "name"), ("Email", "email"), ("Reachable via", "reachable_via"), ("Instagram", "instagram"),
        ("Instagram DM link", "instagram_dm_link"), ("SoundCloud", "soundcloud"), ("Website / link-in-bio", "website"),
        ("Location", "location"), ("Followers (max)", "followers"), ("Bio", "bio"), ("Sources", "sources"), ("First seen", "first_seen"),
    ], master, widths={"name": 26, "email": 34, "instagram_dm_link": 34, "soundcloud": 38, "bio": 70, "website": 30},
        link_cols=("instagram_dm_link", "soundcloud"), int_cols=("followers",))

    write_sheet(wb, "Instagram", [
        ("Handle", "handle"), ("Name", "name"), ("Profile", "profile_url"), ("DM link", "dm_link"), ("Email", "email"),
        ("Bio", "bio"), ("Followers", "followers"), ("Following", "following"), ("Posts", "posts"), ("Location", "location"),
        ("'artist' in bio", "is_artist_in_bio"), ("Website", "website"), ("Found via", "source_query"), ("First seen", "first_seen"),
    ], ig_rows, widths={"profile_url": 38, "dm_link": 30, "email": 32, "bio": 70, "source_query": 40},
        link_cols=("profile_url", "dm_link"), int_cols=("followers", "following", "posts"))

    write_sheet(wb, "SoundCloud", [
        ("Handle", "handle"), ("Name", "name"), ("Profile", "profile_url"), ("Email", "email"),
        ("Instagram (from bio)", "instagram_handle"), ("DM link", "dm_link"), ("Bio", "bio"), ("Followers", "followers"),
        ("Location", "location"), ("Verified", "verified"), ("Website", "website"), ("Found via", "source_query"), ("First seen", "first_seen"),
    ], sc_rows, widths={"profile_url": 38, "dm_link": 36, "email": 32, "bio": 70, "source_query": 40},
        link_cols=("profile_url", "dm_link"), int_cols=("followers",))

    write_sheet(wb, "Group Leads", [
        ("Group name (from a sidebar)", "name"), ("Members", "members"), ("Resolved to a URL?", "resolved"), ("Found via", "source_query"),
    ], leads, widths={"name": 50, "source_query": 40}, int_cols=("members",))

    out = OUTPUT_DIR / "artispreneur_target_list.xlsx"
    wb.save(out)
    print(f"Saved {out}\n  {len(groups)} groups | {len(master)} unique artists "
          f"({sum(1 for p in master if p['email'])} with email, {sum(1 for p in master if p['instagram_dm_link'] or p['soundcloud'])} with DM link)")


if __name__ == "__main__":
    main()
