#!/usr/bin/env python3
"""
Apply the generated seed batch SQL files to the website Supabase project.

Usage:
  SUPABASE_MGMT_TOKEN=<token> python3 apply_seed_batches.py [--from N] [--to M]

Robust against the proxy's RemoteDisconnected-after-success quirk: after any
ambiguous failure the script checks seed_import_progress for the batch number
and only re-applies when the batch is genuinely missing. Each batch is
idempotent by construction (progress guard + ON CONFLICT DO NOTHING).
"""
import glob
import json
import os
import socket
import sys
import time
import urllib.request
import urllib.error

socket.setdefaulttimeout(600)

REF = "nzkhlyqikntykqnlerkj"
BATCHDIR = os.path.expanduser("~/workspace/starter-pack-contacts/hidden_files/seed_batches")


def mgmt_post(path, payload, tries=5):
    token = os.environ["SUPABASE_MGMT_TOKEN"]
    body = json.dumps(payload).encode()
    last = None
    for a in range(tries):
        r = urllib.request.Request(
            f"https://api.supabase.com/v1/projects/{REF}{path}",
            data=body,
            headers={"Authorization": f"Bearer {token}",
                     "Content-Type": "application/json",
                     "Content-Length": str(len(body))})
        try:
            with urllib.request.urlopen(r, timeout=600) as resp:
                return ("ok", resp.status)
        except urllib.error.HTTPError as e:
            return ("http_error", f"{e.code} {e.read().decode()[:200]}")
        except Exception as e:
            last = f"{type(e).__name__} {str(e)[:100]}"
            print(f"    attempt {a}: {last}", flush=True)
            time.sleep(4 * (a + 1))
    return ("ambiguous", last)


def q(sql):
    token = os.environ["SUPABASE_MGMT_TOKEN"]
    body = json.dumps({"query": sql}).encode()
    for a in range(5):
        r = urllib.request.Request(
            f"https://api.supabase.com/v1/projects/{REF}/database/query/read-only",
            data=body,
            headers={"Authorization": f"Bearer {token}",
                     "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(r, timeout=120) as resp:
                return json.loads(resp.read().decode())
        except Exception as e:
            print(f"    q retry {a}: {type(e).__name__}", flush=True)
            time.sleep(4)
    raise RuntimeError("query failed: " + sql[:80])


def batch_done(n):
    rows = q(f"select 1 from seed_import_progress where batch = {n}")
    return len(rows) > 0


def main():
    if "SUPABASE_MGMT_TOKEN" not in os.environ:
        sys.exit("SUPABASE_MGMT_TOKEN env var required")
    files = sorted(glob.glob(os.path.join(BATCHDIR, "batch_*.sql")))
    lo, hi = 0, len(files)
    for arg in sys.argv[1:]:
        if arg == "--from":
            lo = int(sys.argv[sys.argv.index(arg) + 1])
        if arg == "--to":
            hi = int(sys.argv[sys.argv.index(arg) + 1])
    print(f"batches {lo}..{hi - 1} ({len(files)} files total)", flush=True)
    applied, skipped = 0, 0
    for path in files[lo:hi]:
        n = int(os.path.basename(path).split("_")[1].split(".")[0])
        if batch_done(n):
            skipped += 1
            continue
        sql = open(path).read()
        status, info = mgmt_post("/database/migrations",
                                {"name": f"consol_seed_batch_{n:04d}", "query": sql})
        if status == "http_error":
            print(f"batch {n}: HTTP ERROR {info} — stopping", flush=True)
            sys.exit(1)
        # ok or ambiguous: verify via the progress table
        for _ in range(6):
            if batch_done(n):
                break
            time.sleep(5)
        else:
            print(f"batch {n}: NOT confirmed in progress table — stopping", flush=True)
            sys.exit(1)
        applied += 1
        if applied % 10 == 0:
            print(f"  ...{applied} applied this run ({skipped} already done)", flush=True)
    print(f"done: {applied} applied, {skipped} already done", flush=True)


if __name__ == "__main__":
    main()
