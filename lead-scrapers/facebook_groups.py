"""Find Facebook groups about music and save name / url / description / members / category / location.

Facebook blocks direct scraping (and Firecrawl refuses facebook.com), so this works the legal, stable
way: it asks Firecrawl's web search for publicly indexed group pages, then cleans and de-duplicates them.

    python facebook_groups.py --dry-run               # see the plan + cost, no key needed
    python facebook_groups.py --max-queries 50        # run 50 searches
    python facebook_groups.py --resolve --resolve-limit 100   # turn sidebar group names into real group URLs
    python facebook_groups.py --from-json saved.json  # parse a saved search response
"""
import argparse
import re
from difflib import SequenceMatcher

from common import OUTPUT_DIR, CsvStore, Firecrawl, load_results_json, now, parse_count, print_plan, run_queries
from queries import facebook_queries
from taxonomy import classify_category, detect_location

FIELDS = ["group_key", "name", "url", "description", "members", "members_raw", "privacy", "category",
          "location", "status", "sample_post_title", "source_query", "first_seen"]
LEAD_FIELDS = ["lead_key", "name", "members", "members_raw", "resolved", "source_query"]

GROUP_RX = re.compile(r"facebook\.com/groups/([^/?#]+)", re.I)
RESERVED_KEYS = {"feed", "discover", "joins", "create", "category", "search", "notifications", "pending"}
NAME_SUFFIX_RX = re.compile(r"\s*[|\-–—]\s*Facebook\s*$", re.I)
MEMBERS_RX = re.compile(r"(\d[\d.,]*\s?[KkMm]?)\+?\s+members", re.I)
PRIVACY_RX = re.compile(r"\b(Private|Public) group\b", re.I)
# Post pages carry a sidebar like "Join · INDEPENDENT ARTISTS. 12K members. Join · Indie Music Promotion. 55K members"
LEAD_RX = re.compile(r"Join[\s·.]+(?P<name>[^·\d][^·]{2,79}?)[.\s]+(?P<n>\d[\d.,]*\s?[KkMm]?)\s+members", re.I)


def parse_group_result(r: dict) -> dict | None:
    url = r.get("url", "")
    m = GROUP_RX.search(url)
    if not m:
        return None
    key = m.group(1)
    if key.lower() in RESERVED_KEYS:
        return None
    path_after = url.split(key, 1)[1]
    is_home = not re.search(r"/(posts|permalink|permalinks|media|events|files|learning_content)\b", path_after)
    title, desc = r.get("title", "") or "", r.get("description", "") or ""
    row = {"group_key": key, "url": f"https://www.facebook.com/groups/{key}/", "first_seen": now()}
    if is_home:
        name = NAME_SUFFIX_RX.sub("", title).strip()
        row.update(name=name, description=desc, status="home" if name else "needs_name")
        mm = MEMBERS_RX.search(desc)
        if mm:
            row["members_raw"], row["members"] = mm.group(1).strip(), parse_count(mm.group(1).strip().replace(" ", "")) or ""
        pm = PRIVACY_RX.search(desc)
        if pm:
            row["privacy"] = pm.group(1).title()
        text = f"{name} {desc}"
        row["category"] = classify_category(name, desc)
    else:
        # A post title is NOT the group's name. Keep it as context; the URL is still a valid target.
        row.update(name="", status="needs_name", sample_post_title=title)
        text = title
        row["category"] = classify_category(title)
    row["location"] = detect_location(text)
    return row


def parse_member_leads(desc: str) -> list:
    leads = []
    for m in LEAD_RX.finditer(desc or ""):
        name = m.group("name").strip(" .·")
        if name.endswith("...") or len(name) < 4:
            continue  # truncated by the search engine: can't be searched reliably
        leads.append({"lead_key": name.lower(), "name": name, "members_raw": m.group("n").strip(),
                      "members": parse_count(m.group("n").strip().replace(" ", "")) or ""})
    return leads


def save_group(groups: CsvStore, row: dict) -> bool:
    """Insert/merge a group. A row we only knew from a post gets upgraded once we see its home page."""
    existing = groups.rows.get(row["group_key"])
    upgrade = bool(existing and existing.get("status") == "needs_name" and row["status"] == "home")
    return groups.upsert(row, overwrite=upgrade)


def make_handler(groups: CsvStore, leads: CsvStore):
    def handler(results, query, meta):
        new = 0
        for r in results:
            row = parse_group_result(r)
            if row:
                row["source_query"] = query
                if not row.get("location") and meta.get("geo"):
                    row["location"] = detect_location(meta["geo"]) or meta["geo"]
                new += save_group(groups, row)
            for lead in parse_member_leads(r.get("description", "")):
                lead["source_query"] = query
                leads.upsert(lead)
        return new
    return handler


def _norm(text: str) -> str:
    return re.sub(r"[^a-z0-9 ]+", "", text.lower().replace("&", "and")).strip()


def names_match(lead_name: str, page_name: str) -> bool:
    """Facebook adds suffixes like '| Get New Fans', so accept a prefix match as well as a close match."""
    a, b = _norm(lead_name), _norm(page_name)
    return bool(a and b) and (SequenceMatcher(None, a, b).ratio() >= 0.85 or (len(a) >= 12 and b.startswith(a)))


def resolve_leads(fc: Firecrawl, groups: CsvStore, leads: CsvStore, limit: int):
    """Snowball: a group name we only saw in someone's sidebar -> search for its real page + URL."""
    todo = [r for r in leads.rows.values() if not r.get("resolved")][:limit]
    for i, lead in enumerate(todo, 1):
        for r in fc.search(f'site:facebook.com/groups "{lead["name"]}"', limit=5):
            parsed = parse_group_result(r)
            if not parsed or parsed["status"] != "home":
                continue
            if names_match(lead["name"], parsed["name"]):
                parsed["members"], parsed["members_raw"] = lead["members"], lead["members_raw"]
                parsed["source_query"] = f"sidebar lead: {lead['name']}"
                save_group(groups, parsed)
                lead["resolved"] = "yes"
                break
        print(f"[lead {i}/{len(todo)}] {lead['name']} -> {'found' if lead.get('resolved') else 'no match'}")
    groups.save()
    leads.save()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--max-queries", type=int, default=25)
    ap.add_argument("--offset", type=int, default=0, help="skip the first N queries (to continue a big run)")
    ap.add_argument("--limit", type=int, default=30, help="results per search (max 100)")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--resolve", action="store_true", help="look up the real group page for names seen in post sidebars")
    ap.add_argument("--resolve-limit", type=int, default=50)
    ap.add_argument("--from-json", help="parse a saved Firecrawl search response instead of calling the API")
    args = ap.parse_args()

    groups = CsvStore(OUTPUT_DIR / "facebook_groups.csv", FIELDS, "group_key")
    leads = CsvStore(OUTPUT_DIR / "facebook_group_leads.csv", LEAD_FIELDS, "lead_key")
    queries = facebook_queries()

    if args.from_json:
        n = make_handler(groups, leads)(load_results_json(args.from_json), "(saved json)", {})
        groups.save(); leads.save()
        print(f"parsed file: +{n} new groups, {len(groups)} total")
        return
    if args.dry_run:
        print_plan("Facebook groups", queries, args.max_queries, args.offset, args.limit)
        return

    fc = Firecrawl()
    if args.resolve:
        resolve_leads(fc, groups, leads, args.resolve_limit)
    else:
        run_queries(fc, queries, make_handler(groups, leads), args.max_queries, args.offset, args.limit, [groups, leads])
    print(f"Done. {len(groups)} groups saved to {groups.path} (credits spent this run ~{fc.credits_spent})")


if __name__ == "__main__":
    main()
