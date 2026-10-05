"""Find Instagram profiles of music artists (handle, bio, email, follower count, DM link).

Logging in to Instagram and scraping it directly gets accounts banned quickly, so this uses Firecrawl's
web search, which returns public profile snippets (name, bio, follower counts, booking emails).

    python instagram_artists.py --dry-run
    python instagram_artists.py --max-queries 100
    python instagram_artists.py --from-json saved.json

Every row gets a DM link (https://ig.me/m/<handle>) because that only needs the handle.
"""
import argparse
import re

from common import (LINK_IN_BIO_RX, OUTPUT_DIR, CsvStore, Firecrawl, find_emails, load_results_json, now,
                    parse_count, print_plan, run_queries)
from queries import instagram_queries
from taxonomy import detect_location

FIELDS = ["handle", "name", "profile_url", "dm_link", "bio", "email", "website", "location", "followers",
          "following", "posts", "is_artist_in_bio", "source_query", "first_seen"]

RESERVED = {"p", "reel", "reels", "explore", "stories", "tv", "accounts", "about", "directory", "web", "popular"}
HANDLE_RX = re.compile(r"instagram\.com/([A-Za-z0-9._]{1,30})(?:/|$|\?)")
TITLE_RX = re.compile(r"^(?P<name>.*?)\s*\(@(?P<handle>[A-Za-z0-9._]+)\)(?P<rest>.*)$")
MUSIC_RX = re.compile(r"\b(artist|rapper|singer|songwriter|producer|beat ?maker|dj|musician|band|vocalist|"
                      r"hip[- ]?hop|r&b|recording|mc|composer|bassist|guitarist|drummer)\b", re.I)
ARTIST_RX = re.compile(r"\bartist(s|ry)?\b", re.I)
STATS_PREFIX_RX = re.compile(r"^[\d.,KkMm+]+\s+followers\s*[·.]\s*[\d.,KkMm+]+\s+following\s*[·.]?\s*(?:[\d.,KkMm+]+\s+posts\s*[·.]?\s*)?(?:@[\w.]+:\s*)?[“\"]?")
COUNT_RX = {k: re.compile(rf"([\d.,]+[KkMm]?)\+?\s+{k}", re.I) for k in ("followers", "following", "posts")}


def parse_profile(r: dict) -> dict | None:
    url, title, desc = r.get("url", ""), r.get("title", "") or "", r.get("description", "") or ""
    m = HANDLE_RX.search(url)
    if not m or m.group(1).lower() in RESERVED:
        return None
    handle = m.group(1)
    tm = TITLE_RX.match(title)
    is_profile_page = bool(tm) or "Instagram" in title and re.search(r"instagram\.com/[^/]+/?$", url)
    if not is_profile_page or (tm and tm.group("handle").lower() != handle.lower()):
        return None  # a post/reel result, not a profile
    name = (tm.group("name") if tm else re.sub(r"\s*[-–·•].*Instagram.*$", "", title)).strip()
    rest = tm.group("rest") if tm else ""
    loc = ""
    lm = re.search(r"·\s*([^·]+?)\s*·\s*Instagram", rest)
    if lm:
        loc = lm.group(1).strip()
    bio = STATS_PREFIX_RX.sub("", desc).strip(" ”\"…")
    bio = re.sub(r"\s*[.·]?\s*Follow\.?$", "", bio).strip()
    emails = find_emails(desc)
    link = LINK_IN_BIO_RX.search(desc)
    row = {
        "handle": handle, "name": name, "profile_url": f"https://www.instagram.com/{handle}/",
        "dm_link": f"https://ig.me/m/{handle}", "bio": bio, "email": emails[0] if emails else "",
        "website": link.group(0).rstrip(".,") if link else "", "location": loc or detect_location(bio),
        "is_artist_in_bio": "yes" if ARTIST_RX.search(f"{name} {bio}") else "no", "first_seen": now(),
    }
    for k, rx in COUNT_RX.items():
        cm = rx.search(desc)
        if cm:
            row[k] = parse_count(cm.group(1)) or ""
    row["_is_music"] = bool(MUSIC_RX.search(f"{name} {bio}"))
    return row


def make_handler(store: CsvStore, require_music: bool = True):
    def handler(results, query, meta):
        new = 0
        for r in results:
            row = parse_profile(r)
            if not row or (require_music and not row.pop("_is_music")):
                continue
            row.pop("_is_music", None)
            row["source_query"] = query
            if not row["location"] and meta.get("geo"):
                row["location"] = meta["geo"]
            new += store.upsert(row)
        return new
    return handler


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--max-queries", type=int, default=25)
    ap.add_argument("--offset", type=int, default=0)
    ap.add_argument("--limit", type=int, default=50, help="results per search (max 100)")
    ap.add_argument("--keep-non-music", action="store_true", help="don't filter out profiles with no music keyword")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--from-json")
    args = ap.parse_args()

    store = CsvStore(OUTPUT_DIR / "instagram_artists.csv", FIELDS, "handle")
    queries = instagram_queries()
    handler = make_handler(store, require_music=not args.keep_non_music)
    if args.from_json:
        n = handler(load_results_json(args.from_json), "(saved json)", {})
        store.save()
        print(f"parsed file: +{n} new profiles, {len(store)} total")
        return
    if args.dry_run:
        print_plan("Instagram artists", queries, args.max_queries, args.offset, args.limit)
        return
    fc = Firecrawl()
    run_queries(fc, queries, handler, args.max_queries, args.offset, args.limit, [store])
    with_email = sum(1 for r in store.rows.values() if r["email"])
    print(f"Done. {len(store)} profiles ({with_email} with email) in {store.path}; credits this run ~{fc.credits_spent}")


if __name__ == "__main__":
    main()
