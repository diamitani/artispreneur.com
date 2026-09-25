#!/usr/bin/env python3
"""
Apply seed batches as a handful of LARGE server-side migrations.

Each migration contains ~20 batch files concatenated (one INSERT...SELECT per
batch, all in one transaction). This turns ~1,200 fragile API calls into ~10.

Infinite retry with backoff on network failures. Progress tracked in
seed_import_progress (per-batch rows), so reruns skip completed batches.

Usage: SUPABASE_MGMT_TOKEN=... python3 apply_seed_bulk.py
"""
import json
import os
import re
import socket
import sys
import time
import urllib.request
import urllib.error

socket.setdefaulttimeout(900)

REF = "nzkhlyqikntykqnlerkj"
TOKEN = os.environ["SUPABASE_MGMT_TOKEN"]
BASE = os.path.dirname(os.path.abspath(__file__))
BDIR = os.path.join(BASE, "hidden_files", "seed_batches")
CHUNK = 5  # batch files per migration (~1MB; the endpoint rejects ~3MB+)


def mgmt_query(sql):
    body = json.dumps({"query": sql}).encode()
    for a in range(999):
        r = urllib.request.Request(
            f"https://api.supabase.com/v1/projects/{REF}/database/query/read-only",
            data=body,
            headers={"Authorization": f"Bearer {TOKEN}",
                     "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(r, timeout=300) as resp:
                return json.loads(resp.read().decode())
        except urllib.error.HTTPError as e:
            # SQL error, not network: fail fast instead of retrying forever
            raise RuntimeError(f"query failed: HTTP {e.code} {e.read()[:300]}")
        except Exception as e:
            time.sleep(min(5 * (a + 1), 60))


def mgmt_migrate(name, sql):
    body = json.dumps({"name": name, "query": sql}).encode()
    for a in range(999):
        r = urllib.request.Request(
            f"https://api.supabase.com/v1/projects/{REF}/database/migrations",
            data=body,
            headers={"Authorization": f"Bearer {TOKEN}",
                     "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(r, timeout=900) as resp:
                return resp.status
        except urllib.error.HTTPError as e:
            # real SQL error: don't retry forever, surface it
            raise RuntimeError(f"migration {name}: HTTP {e.code} {e.read()[:500]}")
        except Exception as e:
            print(f"  net retry {a}: {type(e).__name__}", flush=True)
            time.sleep(min(5 * (a + 1), 60))


def done_batches():
    rows = mgmt_query("select batch from seed_import_progress")
    return {r["batch"] for r in rows}


def main():
    files = sorted(f for f in os.listdir(BDIR) if f.startswith("batch_"))
    total = len(files)
    print(f"{total} batch files, {CHUNK} per migration", flush=True)

    # group into chunks
    chunks = [files[i:i + CHUNK] for i in range(0, total, CHUNK)]

    for ci, chunk in enumerate(chunks):
        # check which batches in this chunk are already done
        done = done_batches()
        pending = []
        for f in chunk:
            n = int(re.search(r"batch_(\d+)", f).group(1))
            if n not in done:
                pending.append((n, f))
        if not pending:
            print(f"chunk {ci}: all done, skipping", flush=True)
            continue

        print(f"chunk {ci}: applying {len(pending)} batches "
              f"({pending[0][0]}..{pending[-1][0]})", flush=True)
        sql = "\n".join(
            open(os.path.join(BDIR, f)).read() for _, f in pending)
        mgmt_migrate(f"consol_seed_chunk_{ci:02d}", sql)

        # verify
        done = done_batches()
        missing = [n for n, _ in pending if n not in done]
        if missing:
            print(f"chunk {ci}: WARNING {len(missing)} batches not recorded: "
                  f"{missing[:5]}", flush=True)
        else:
            print(f"chunk {ci}: verified {len(pending)} batches", flush=True)

    # final count
    rows = mgmt_query(
        "select count(*) as n from directory_listings")
    print("final directory_listings count:", rows[0]["n"], flush=True)


if __name__ == "__main__":
    main()
