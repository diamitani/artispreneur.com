"""Shared plumbing: Firecrawl client (with an on-disk cache), parsing helpers, CSV store.

The cache means you never pay Firecrawl twice for the same query: if a run stops half way,
just run the same command again and it picks up where it left off for free.
"""
import csv
import hashlib
import json
import math
import os
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import requests

ROOT = Path(__file__).parent
CACHE_DIR = ROOT / "cache"
OUTPUT_DIR = ROOT / "output"
API = "https://api.firecrawl.dev/v2"


def now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


# ---------------------------------------------------------------- Firecrawl client
def load_api_key() -> str:
    key = os.environ.get("FIRECRAWL_API_KEY", "")
    if not key:
        for env_file in (ROOT / ".env", ROOT.parent / ".env"):
            if env_file.exists():
                for line in env_file.read_text().splitlines():
                    if line.startswith("FIRECRAWL_API_KEY="):
                        key = line.split("=", 1)[1].strip().strip('"').strip("'")
    return key


class Firecrawl:
    def __init__(self, use_cache: bool = True):
        self.key = load_api_key()
        if not self.key:
            sys.exit(
                "No FIRECRAWL_API_KEY found.\n"
                "1) Get a key at https://firecrawl.dev  2) copy lead-scrapers/.env.example to "
                "lead-scrapers/.env  3) paste the key after FIRECRAWL_API_KEY=\n"
                "(Tip: add --dry-run to see what would run without a key.)"
            )
        self.use_cache = use_cache
        self.credits_spent = 0
        CACHE_DIR.mkdir(exist_ok=True)

    def _post(self, path: str, payload: dict, credits: int) -> dict:
        digest = hashlib.sha1(json.dumps([path, payload], sort_keys=True).encode()).hexdigest()
        cache_file = CACHE_DIR / f"{digest}.json"
        if self.use_cache and cache_file.exists():
            return json.loads(cache_file.read_text())
        for attempt in range(5):
            resp = requests.post(
                f"{API}{path}",
                headers={"Authorization": f"Bearer {self.key}", "Content-Type": "application/json"},
                json=payload,
                timeout=120,
            )
            if resp.status_code == 402:
                sys.exit("Firecrawl says you're out of credits (HTTP 402). Top up, then re-run: cached work is kept.")
            if resp.status_code == 429 or resp.status_code >= 500:
                time.sleep(2 ** attempt * 3)
                continue
            resp.raise_for_status()
            data = resp.json()
            self.credits_spent += credits
            cache_file.write_text(json.dumps(data))
            return data
        raise RuntimeError(f"Firecrawl kept failing for {path} {payload}")

    def search(self, query: str, limit: int = 30) -> list:
        data = self._post("/search", {"query": query, "limit": limit, "sources": ["web"]}, estimate_search_credits(limit))
        return (data.get("data") or {}).get("web", []) or []

    def scrape_markdown(self, url: str) -> str:
        data = self._post("/scrape", {"url": url, "formats": ["markdown"], "onlyMainContent": False}, 1)
        return (data.get("data") or {}).get("markdown", "") or ""


def estimate_search_credits(limit: int) -> int:
    return 2 * math.ceil(limit / 10)  # Firecrawl bills search at 2 credits per 10 results


# ---------------------------------------------------------------- parsing helpers
EMAIL_RX = re.compile(r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(?:\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}")
_BAD_EMAIL_TLDS = {"png", "jpg", "jpeg", "gif", "webp", "svg", "mp3", "mp4", "wav"}
LINK_IN_BIO_RX = re.compile(
    r"(?:https?://)?(?:www\.)?(?:linktr\.ee|beacons\.ai|bio\.link|linkin\.bio|lnk\.bio|hoo\.be|"
    r"stan\.store|solo\.to|campsite\.bio|allmylinks\.com|tr\.ee|ffm\.to|smarturl\.it|"
    r"youtube\.com|youtu\.be|open\.spotify\.com|bandcamp\.com)/?[^\s\"“”)]*",
    re.I,
)


def find_emails(text: str) -> list:
    out = []
    for m in EMAIL_RX.findall(text or ""):
        m = m.strip(".,;:)").lower()
        if m.rsplit(".", 1)[-1] in _BAD_EMAIL_TLDS or m in out:
            continue
        out.append(m)
    return out


def parse_count(raw) -> int | None:
    """'2.2K' -> 2200, '12K+' -> 12000, '1,234' -> 1234, '1.5M' -> 1500000."""
    if raw is None:
        return None
    m = re.match(r"^\s*([\d.,]+)\s*([KkMm]?)\+?\s*$", str(raw))
    if not m:
        return None
    num = m.group(1).replace(",", "")
    try:
        value = float(num)
    except ValueError:
        return None
    value *= {"k": 1_000, "m": 1_000_000}.get(m.group(2).lower(), 1)
    return int(round(value))


# ---------------------------------------------------------------- CSV store
class CsvStore:
    """A CSV file treated like a small database keyed on one column. Re-running never makes duplicates."""

    def __init__(self, path: Path, fields: list, key: str):
        self.path, self.fields, self.key = path, fields, key
        self.rows: dict = {}
        if path.exists():
            with path.open(newline="", encoding="utf-8") as f:
                for row in csv.DictReader(f):
                    self.rows[row[key]] = row

    def upsert(self, new: dict, overwrite: bool = False) -> bool:
        """Insert a row, or fill blanks on an existing one. Returns True if the row was new."""
        k = new[self.key]
        old = self.rows.get(k)
        if old is None:
            self.rows[k] = {f: new.get(f, "") for f in self.fields}
            return True
        for f in self.fields:
            v = new.get(f, "")
            if v not in ("", None) and (overwrite or old.get(f, "") in ("", None)):
                old[f] = v
        return False

    def save(self):
        self.path.parent.mkdir(exist_ok=True, parents=True)
        with self.path.open("w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=self.fields, extrasaction="ignore")
            w.writeheader()
            w.writerows(self.rows.values())

    def __len__(self):
        return len(self.rows)


# ---------------------------------------------------------------- CLI runner
def run_queries(fc, queries, handler, max_queries: int, offset: int, limit: int, store_list: list):
    """Run (query, meta) pairs through Firecrawl search, feed results to handler, save as we go."""
    batch = queries[offset: offset + max_queries]
    for i, (q, meta) in enumerate(batch, 1):
        try:
            results = fc.search(q, limit=limit)
        except Exception as exc:  # keep going; one bad query shouldn't kill a 500-query run
            print(f"  ! skipped query ({exc}): {q}")
            continue
        new = handler(results, q, meta)
        print(f"[{i}/{len(batch)}] +{new} new  | credits so far ~{fc.credits_spent} | {q[:90]}")
        if i % 10 == 0:
            for s in store_list:
                s.save()
    for s in store_list:
        s.save()


def print_plan(name: str, queries: list, max_queries: int, offset: int, limit: int):
    batch = queries[offset: offset + max_queries]
    credits = len(batch) * estimate_search_credits(limit)
    print(f"{name}: {len(queries)} queries available; this run would use {len(batch)} (offset {offset}).")
    print(f"Estimated Firecrawl cost: up to ~{credits:,} credits (cached queries are free).")
    for q, _ in batch[:8]:
        print("   e.g.", q)


def load_results_json(path: str) -> list:
    """Read a saved Firecrawl search response (list of results, or {'data': {'web': [...]}})."""
    data = json.loads(Path(path).read_text())
    if isinstance(data, dict):
        data = (data.get("data") or {}).get("web", [])
    return data
