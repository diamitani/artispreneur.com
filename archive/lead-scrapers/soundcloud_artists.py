"""Find SoundCloud artists (name, profile url, bio, email, followers, location, Instagram handle).

Two sources, both public:
  --mode search   Firecrawl web search for profiles whose bio shows a booking email (best email yield)
  --mode people   Scrape SoundCloud's own people-search pages by role x city (best volume, ~10 per page, no emails)

    python soundcloud_artists.py --mode search --max-queries 100
    python soundcloud_artists.py --mode people --max-queries 100
    python soundcloud_artists.py --dry-run
    python soundcloud_artists.py --from-json saved.json
"""
import argparse
import re

from common import (LINK_IN_BIO_RX, OUTPUT_DIR, CsvStore, Firecrawl, find_emails, load_results_json, now,
                    parse_count, print_plan, run_queries)
from queries import soundcloud_people_urls, soundcloud_search_queries
from taxonomy import detect_location

FIELDS = ["handle", "name", "profile_url", "dm_link", "instagram_handle", "bio", "email", "website", "location",
          "followers", "verified", "source_query", "first_seen"]

SC_RESERVED = {"search", "discover", "charts", "you", "upload", "pages", "terms-of-use", "stream", "feed", "popular",
               "tags", "mobile", "creators", "artists", "going-mobile", "jobs", "legal", "imprint", "company", "topic", "getstarted"}
URL_RX = re.compile(r"^https?://(?:www\.|m\.)?soundcloud\.com/([A-Za-z0-9_\-]+)/?$")
FOLLOWERS_RX = re.compile(r"([\d.,]+[KkMm]?)\s+Followers", re.I)
IG_RX = re.compile(r"(?:instagram\.com/|\b(?:IG|insta(?:gram)?)\s*[:@\-]*\s*@?)([A-Za-z0-9._]{3,30})", re.I)
TITLE_JUNK_RX = re.compile(r"^(?:Stream\s+)?(?P<n>.*?)\s*(?:music\s*\|.*|-\s*SoundCloud.*|\|.*)?$", re.I)


def instagram_from_text(text: str) -> str:
    m = IG_RX.search(text or "")
    return m.group(1).strip(".") if m and m.group(1).lower() not in {"is", "me", "at", "for", "and", "the"} else ""


def row_from(handle, name, bio, location, followers, query, verified="", extra_text=""):
    emails = find_emails(bio)
    link = LINK_IN_BIO_RX.search(bio or "")
    ig = instagram_from_text(f"{bio} {extra_text}")
    url = f"https://soundcloud.com/{handle}"
    return {
        "handle": handle, "name": name, "profile_url": url, "dm_link": f"https://ig.me/m/{ig}" if ig else url,
        "instagram_handle": ig, "bio": (bio or "").strip(), "email": emails[0] if emails else "",
        "website": link.group(0).rstrip(".,") if link else "", "location": location or detect_location(bio),
        "followers": followers if followers is not None else "", "verified": verified,
        "source_query": query, "first_seen": now(),
    }


def parse_search_result(r: dict, query: str = "") -> dict | None:
    m = URL_RX.match(r.get("url", ""))
    if not m or m.group(1).lower() in SC_RESERVED:
        return None
    title, desc = r.get("title", "") or "", r.get("description", "") or ""
    name = TITLE_JUNK_RX.match(title).group("n").strip() or m.group(1)
    fm = FOLLOWERS_RX.search(desc)
    followers = parse_count(fm.group(1)) if fm else None
    bio = re.sub(r"^.*?Followers\s*·\s*[\d.,KkMm]+\s*Following\.?\s*(?:Play All\s*)?(?:Follow\s*)?", "", desc).strip(" .") or desc
    return row_from(m.group(1), name, bio, "", followers, query)


# Markdown from a people-search page looks like:
#   - [Visit Shortterms’s profile](https://soundcloud.com/shortterms "...")
#   ## [Shortterms](https://soundcloud.com/shortterms "...")   Verified
#   ### Indie Artist       Houston / United States
#   - [3,444 followers3,444 followers](https://soundcloud.com/shortterms/followers)
BLOCK_SPLIT_RX = re.compile(r"-\s+\[Visit [^\]]+’s profile\]")
H2_RX = re.compile(r"^##\s+\[(?P<name>[^\]]+)\]\((?P<url>https://soundcloud\.com/[^\s)\"]+)[^)]*\)(?P<tail>.*)$", re.M)
H3_RX = re.compile(r"^###\s+(?P<text>.+)$", re.M)
FOLLOW_LINK_RX = re.compile(r"\[([\d,]+) followers", re.I)


def parse_people_page(markdown: str, query: str = "") -> list:
    rows = []
    for block in BLOCK_SPLIT_RX.split(markdown)[1:]:
        h2 = H2_RX.search(block)
        if not h2:
            continue
        um = URL_RX.match(h2.group("url"))
        if not um or um.group(1).lower() in SC_RESERVED:
            continue
        tagline, location = "", ""
        h3 = H3_RX.search(block)
        if h3:
            parts = [p.strip() for p in re.split(r"\s{2,}", h3.group("text").strip()) if p.strip()]
            if parts and " / " in parts[-1] and len(parts) > 1:
                location = parts.pop()
            elif len(parts) == 1 and " / " in parts[0] and len(parts[0]) < 60:
                location, parts = parts[0], []
            tagline = " ".join(parts)
        fm = FOLLOW_LINK_RX.search(block)
        rows.append(row_from(um.group(1), h2.group("name").strip(), tagline, location.replace(" / ", ", "),
                             parse_count(fm.group(1)) if fm else None, query,
                             verified="yes" if "Verified" in h2.group("tail") else ""))
    return rows


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--mode", choices=["search", "people"], default="search")
    ap.add_argument("--max-queries", type=int, default=25)
    ap.add_argument("--offset", type=int, default=0)
    ap.add_argument("--limit", type=int, default=50)
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--from-json")
    args = ap.parse_args()

    store = CsvStore(OUTPUT_DIR / "soundcloud_artists.csv", FIELDS, "handle")

    def search_handler(results, query, meta):
        new = 0
        for r in results:
            row = parse_search_result(r, query)
            if row:
                new += store.upsert(row)
        return new

    if args.from_json:
        n = search_handler(load_results_json(args.from_json), "(saved json)", {})
        store.save()
        print(f"parsed file: +{n} new profiles, {len(store)} total")
        return

    if args.mode == "search":
        queries = soundcloud_search_queries()
        if args.dry_run:
            return print_plan("SoundCloud search", queries, args.max_queries, args.offset, args.limit)
        fc = Firecrawl()
        run_queries(fc, queries, search_handler, args.max_queries, args.offset, args.limit, [store])
    else:
        urls = soundcloud_people_urls()
        batch = urls[args.offset: args.offset + args.max_queries]
        if args.dry_run:
            print(f"SoundCloud people pages: {len(urls)} available; this run {len(batch)} pages ~{len(batch)} credits")
            return
        fc = Firecrawl()
        for i, (url, meta) in enumerate(batch, 1):
            try:
                rows = parse_people_page(fc.scrape_markdown(url), url)
            except Exception as exc:
                print(f"  ! skipped {url}: {exc}")
                continue
            new = sum(store.upsert(r) for r in rows)
            print(f"[{i}/{len(batch)}] +{new} new | {meta.get('term')} / {meta.get('geo') or 'global'}")
            if i % 10 == 0:
                store.save()
        store.save()
    with_email = sum(1 for r in store.rows.values() if r["email"])
    print(f"Done. {len(store)} SoundCloud artists ({with_email} with email) in {store.path}; credits this run ~{fc.credits_spent}")


if __name__ == "__main__":
    main()
