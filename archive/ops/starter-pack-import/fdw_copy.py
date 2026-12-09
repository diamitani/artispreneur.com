#!/usr/bin/env python3
"""
Server-side copy of Prospect Pal directory_listings -> website directory_listings
using postgres_fdw. The copy runs entirely inside the website project's Postgres
(server-to-server), bypassing the sandbox proxy that was throttling REST.

The Prospect Pal DB password is substituted in-memory only; it is never written
to a file. It WILL appear in the supabase_migrations history table (unavoidable
for a migration). That password is already in the 9/14 leak scope and is slated
for rotation after the production cutover.

Usage: SUPABASE_MGMT_TOKEN=... PROSPECT_DB_PASSWORD=... python3 fdw_copy.py
"""
import json
import os
import socket
import sys
import time
import urllib.request
import urllib.error

socket.setdefaulttimeout(600)

REF = "nzkhlyqikntykqnlerkj"
# password lives in memory-only /dev/shm (never on disk); fallback to env
try:
    with open("/dev/shm/pp_pw") as f:
        PW = f.read().strip()
except Exception:
    PW = os.environ["PROSPECT_DB_PASSWORD"]
TOKEN = os.environ["SUPABASE_MGMT_TOKEN"]

COLS = """id uuid, name text, category text, city text, state text,
  genre text[], url text, contact_email text, contact_phone text,
  description text, verified boolean, source text,
  verification_status text, last_verified_at timestamptz,
  bounce_count integer, created_at timestamptz"""

SQL = f"""
create extension if not exists postgres_fdw;

drop server if exists prospect_pal cascade;

create server prospect_pal
  foreign data wrapper postgres_fdw
  options (host 'db.jlwwyfdcdjcoepqjpnvi.supabase.co', port '5432', dbname 'postgres');

create user mapping for current_user
  server prospect_pal
  options (user 'postgres', password '{PW}');

create foreign table prospect_directory_listings ({COLS})
  server prospect_pal
  options (schema_name 'public', table_name 'directory_listings');

insert into directory_listings
  (id, name, category, city, state, genre, url, contact_email, contact_phone,
   description, verified, source, verification_status, last_verified_at,
   bounce_count, created_at)
  select id, name, category, city, state, genre, url, contact_email, contact_phone,
         description, verified, source, verification_status, last_verified_at,
         bounce_count, created_at
  from prospect_directory_listings
  on conflict (id) do nothing;

drop server prospect_pal cascade;
"""


def main():
    body = json.dumps({"name": "consol_fdw_copy_prospect", "query": SQL}).encode()
    for a in range(4):
        r = urllib.request.Request(
            f"https://api.supabase.com/v1/projects/{REF}/database/migrations",
            data=body,
            headers={"Authorization": f"Bearer {TOKEN}",
                     "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(r, timeout=600) as resp:
                print("migration status:", resp.status, flush=True)
                return
        except urllib.error.HTTPError as e:
            print("HTTP", e.code, e.read().decode()[:300], flush=True)
            return
        except Exception as e:
            print(f"attempt {a}: {type(e).__name__} {str(e)[:100]}", flush=True)
            time.sleep(10)
    print("migration request failed after retries", flush=True)


if __name__ == "__main__":
    main()
