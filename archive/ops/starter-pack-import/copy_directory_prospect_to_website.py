#!/usr/bin/env python3
"""
Copy directory_listings from the Prospect Pal Supabase project to the
Artispreneur "website" Supabase project.

Usage:
  PROSPECT_SERVICE_KEY=<key> WEBSITE_SERVICE_KEY=<key> python3 copy_directory_prospect_to_website.py [--dry-run]

Robust against flaky network: per-request retries with backoff, small pages,
and resume from a local progress file (~/workspace/starter-pack-contacts/
hidden_files/copy_progress.json). Idempotent: website inserts use
Prefer: resolution=ignore-duplicates on the preserved source UUID, so
re-runs only add rows that are not already there.
"""
import glob
import gzip
import json
import os
import sys
import time
import urllib.request
import urllib.error

PROSPECT_URL = "https://jlwwyfdcdjcoepqjpnvi.supabase.co"
WEBSITE_URL = "https://nzkhlyqikntykqnlerkj.supabase.co"
PAGE = 25
POST_BATCH = 200  # accumulate pages; one website POST per 200 rows
DRY_RUN = "--dry-run" in sys.argv
PROGRESS_FILE = os.path.expanduser(
    "~/workspace/starter-pack-contacts/hidden_files/copy_progress.json")


def req(url, key, data=None, headers_extra=None, tries=15):
    headers = {
        "apikey": key,
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
        "Accept-Encoding": "gzip",  # proxy drops large plain responses; gzipped ones pass
    }
    if headers_extra:
        headers.update(headers_extra)
    body = json.dumps(data).encode() if data is not None else None
    last = None
    for a in range(tries):
        try:
            r = urllib.request.Request(
                url, data=body, headers=headers,
                method="POST" if data is not None else "GET")
            with urllib.request.urlopen(r, timeout=120) as resp:
                raw = resp.read()
                if resp.headers.get("Content-Encoding") == "gzip":
                    raw = gzip.decompress(raw)
                parsed = json.loads(raw.decode()) if raw else None
                return parsed, resp.headers
        except urllib.error.HTTPError as e:
            # Don't retry 4xx (except 429)
            if e.code == 429 or 500 <= e.code < 600:
                last = e
                time.sleep(2 * (a + 1))
                continue
            raise
        except Exception as e:  # IncompleteRead, timeouts, disconnects
            last = e
            time.sleep(2 * (a + 1))
    raise RuntimeError(f"request failed after {tries} tries: {url} ({last})")


def count(url, key):
    _, headers = req(f"{url}/rest/v1/directory_listings?select=id&limit=0",
                    key, headers_extra={"Prefer": "count=exact"})
    cr = headers.get("Content-Range", "")
    return int(cr.split("/")[-1]) if "/" in cr else -1


def req_forever(url, key, data=None, headers_extra=None):
    """Retry a request indefinitely (proxy fails in bursts); only returns on success."""
    attempt = 0
    while True:
        try:
            return req(url, key, data=data, headers_extra=headers_extra, tries=8)
        except RuntimeError as e:
            attempt += 1
            wait = min(300, 30 * attempt)
            print(f"  page failing ({attempt}x), waiting {wait}s ...", flush=True)
            time.sleep(wait)


def load_progress():
    try:
        with open(PROGRESS_FILE) as f:
            return json.load(f).get("offset", 0)
    except Exception:
        return 0


def save_progress(offset):
    os.makedirs(os.path.dirname(PROGRESS_FILE), exist_ok=True)
    with open(PROGRESS_FILE, "w") as f:
        json.dump({"offset": offset}, f)


def main():
    pkey = os.environ.get("PROSPECT_SERVICE_KEY", "")
    wkey = os.environ.get("WEBSITE_SERVICE_KEY", "")
    if not pkey or not wkey:
        sys.exit("Set PROSPECT_SERVICE_KEY and WEBSITE_SERVICE_KEY env vars.")

    src_count = count(PROSPECT_URL, pkey)
    print(f"source directory_listings: {src_count}", flush=True)
    if DRY_RUN:
        print("dry run: not copying")
        return

    offset = load_progress()
    if offset:
        print(f"resuming from offset {offset}", flush=True)
    sent = 0
    buf = []
    flushed_offset = offset
    def flush():
        nonlocal flushed_offset
        if not buf:
            return
        _, _ = req_forever(
            f"{WEBSITE_URL}/rest/v1/directory_listings",
            wkey, data=buf,
            headers_extra={"Prefer": "return=minimal,resolution=ignore-duplicates"})
        flushed_offset += len(buf)
        buf.clear()
        save_progress(flushed_offset)
    while True:
        rows, _ = req_forever(
            f"{PROSPECT_URL}/rest/v1/directory_listings"
            f"?select=*&order=id&limit={PAGE}&offset={offset}", pkey)
        if not rows:
            break
        buf.extend(rows)
        offset += len(rows)
        sent += len(rows)
        if len(buf) >= POST_BATCH:
            flush()
        if sent % 1000 == 0 or len(rows) < PAGE:
            print(f"  ...{offset} rows fetched", flush=True)
        if len(rows) < PAGE:
            break
    flush()

    dst_count = count(WEBSITE_URL, wkey)
    print(f"done. sent {sent} rows this run; website directory_listings: {dst_count}",
          flush=True)
    if dst_count != src_count:
        print(f"NOTE: website count ({dst_count}) vs prospect ({src_count}) — "
              f"legacy/seed rows may account for the difference.")


if __name__ == "__main__":
    main()
