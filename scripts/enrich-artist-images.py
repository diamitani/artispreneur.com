#!/usr/bin/env python3
"""Enrich Talent Index artist profile pictures from public og:image tags.

Rights-respecting route only: fetch the artist's own public profile page
(Instagram first, then SoundCloud, then website) with a link-preview
crawler user agent and read its og:image meta tag. No login, no cookies,
no embedded-JSON scraping, no bypassing blocks. Failures keep the
initials fallback. Rate limited, resumable via a state file, and stops
on repeated 403/429 responses instead of hammering a platform.

Note (verified 2026-12-21): Instagram serves a login shell with no
og:image to link-preview crawlers, so Instagram attempts currently
miss; SoundCloud og:image returns the artist avatar. The Instagram
attempt stays first so it activates if Meta restores og tags.

Input: master workbook (--workbook) Artists sheet, or --csv with
public_id,name,instagram_url,soundcloud_url,website_url,followers.
Output: --out-json results and --out-sql idempotent UPDATEs keyed by
public_id setting image_url, image_source, image_verified_at.
Apply SQL only through the custom.supabase-management connector after
confirming the token reaches the Artispreneur project.
"""
import argparse, csv, html, json, re, sys, time, urllib.error, urllib.request
from pathlib import Path

UA = "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)"
OG = re.compile(r'property="og:image"\s+content="([^"]+)"|content="([^"]+)"\s+property="og:image"')
IMAGE_HOSTS = ("cdninstagram.com", "fbcdn.net", "sndcdn.com")

def fetch_og_image(url: str) -> tuple[str | None, str]:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            body = r.read(600_000).decode("utf-8", "ignore")
    except urllib.error.HTTPError as e:
        return None, f"http_{e.code}"
    except Exception as e:  # network, TLS, timeout
        return None, f"error_{type(e).__name__}"
    m = OG.search(body)
    if not m:
        return None, "no_og_image"
    img = html.unescape(m.group(1) or m.group(2))
    if not img.startswith("https://"):
        return None, "non_https_image"
    return img, "ok"

def first_url(value) -> str | None:
    if not value:
        return None
    for token in re.split(r"[;\s]+", str(value)):
        if token.startswith("http"):
            return token.strip().rstrip("),.")
    return None

def load_workbook(path: str) -> list[dict]:
    import openpyxl
    wb = openpyxl.load_workbook(path, read_only=True)
    ws = wb["Artists"]
    rows = ws.iter_rows(values_only=True)
    header = next(rows)
    ix = {c: i for i, c in enumerate(header)}
    out = []
    for r in rows:
        ig = first_url(r[ix["instagram_urls"]])
        if not ig:
            continue
        try:
            followers = int(float(str(r[ix["followers"]]).replace(",", "")))
        except Exception:
            followers = 0
        out.append({
            "public_id": r[ix["entity_id"]], "name": r[ix["name"]],
            "instagram_url": ig,
            "soundcloud_url": first_url(r[ix["soundcloud_urls"]]),
            "website_url": first_url(r[ix["website_urls"]]),
            "followers": followers,
        })
    return out

def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--workbook")
    ap.add_argument("--csv")
    ap.add_argument("--limit", type=int, default=200)
    ap.add_argument("--prefer-soundcloud", action="store_true", help="rank listings with a SoundCloud URL first (avatar og:image is reliable; Instagram og is mostly blocked)")
    ap.add_argument("--delay", type=float, default=1.5, help="seconds between requests")
    ap.add_argument("--state", default="/tmp/artist-image-enrichment-state.json")
    ap.add_argument("--out-json", default="/tmp/artist-image-enrichment.json")
    ap.add_argument("--out-sql", default="/tmp/artist-image-enrichment.sql")
    args = ap.parse_args()

    if args.workbook:
        candidates = load_workbook(args.workbook)
    elif args.csv:
        with open(args.csv, newline="") as f:
            candidates = list(csv.DictReader(f))
        for c in candidates:
            c["followers"] = int(c.get("followers") or 0)
    else:
        ap.error("pass --workbook or --csv")
    candidates.sort(key=lambda c: (bool(c.get("soundcloud_url")) if args.prefer_soundcloud else False, c["followers"]), reverse=True)

    state_path = Path(args.state)
    state = json.loads(state_path.read_text()) if state_path.exists() else {}
    batch = [c for c in candidates if c["public_id"] not in state][: args.limit]
    print(f"candidates={len(candidates)} already_done={len(state)} batch={len(batch)}")

    blocked_streak = 0
    for c in batch:
        result = {"public_id": c["public_id"], "name": c["name"], "followers": c["followers"],
                  "image_url": None, "source": None, "attempts": {}}
        for source, key in (("instagram_og", "instagram_url"),
                            ("soundcloud_og", "soundcloud_url"),
                            ("website_og", "website_url")):
            url = c.get(key)
            if not url:
                continue
            img, status = fetch_og_image(url)
            result["attempts"][source] = status
            time.sleep(args.delay)
            if status in ("http_403", "http_429"):
                blocked_streak += 1
            else:
                blocked_streak = 0
            if img:
                result["image_url"], result["source"] = img, source
                break
            if blocked_streak >= 5:
                print("stopping: repeated 403/429, respecting platform block")
                state[c["public_id"]] = result
                state_path.write_text(json.dumps(state, indent=1))
                return finish(state, args)
        state[c["public_id"]] = result
        state_path.write_text(json.dumps(state, indent=1))  # resumable
    return finish(state, args)

def finish(state: dict, args) -> int:
    results = list(state.values())
    hits = [r for r in results if r["image_url"]]
    by_source: dict[str, int] = {}
    for r in hits:
        by_source[r["source"]] = by_source.get(r["source"], 0) + 1
    Path(args.out_json).write_text(json.dumps(results, indent=1))
    lines = ["-- Artist image enrichment: public og:image only, idempotent.",
             "-- Apply via custom.supabase-management after project check."]
    for r in hits:
        url = r["image_url"].replace("'", "''")
        lines.append(
            "update talent_entities set image_url = '%s', image_source = '%s', "
            "image_verified_at = now() where public_id = '%s' and image_url is null;"
            % (url, r["source"], r["public_id"]))
    Path(args.out_sql).write_text("\n".join(lines) + "\n")
    print(f"done={len(results)} hits={len(hits)} by_source={by_source} "
          f"hit_rate={len(hits)/max(len(results),1):.1%} sql={args.out_sql}")
    return 0

if __name__ == "__main__":
    sys.exit(main())
