#!/usr/bin/env python3
"""Data-health tooling for the Artispreneur directory Rolodex.

Commands:
    verify  --limit N --offset M [--delay S] [--dry-run]
        Rolling machine-verification pass over `directory_listings` ordered by id.
        Per row: email syntax check, MX check (dnspython if available, else the
        row is left `unchecked`), URL HEAD liveness (10s timeout). Writes
        `verification_status` + `last_verified_at`; never infers email delivery or increments `bounce_count`
        from DNS or website checks. Resumable via --offset; rate-limited via --delay.

    ingest <csv>
        Loads a CSV of directory rows (columns: name, category, city, state,
        genre, url, contact_email, description, source), dedupes by contact_email
        then by (lower(name), category), and inserts/updates rows stamped with source.

    report
        Per-category counts by verification_status, % valid, max(last_verified_at).

Connection:
    Primary: SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (PostgREST over urllib,
    stdlib only). Alternate: --dsn <postgres url> (needs psycopg2 installed).

Export entitlement is enforced at the API layer via Stripe, not the DB.
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import re
import socket
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter, defaultdict
from datetime import datetime, timezone

try:
    import dns.resolver  # type: ignore
    HAS_DNSPYTHON = True
except ImportError:
    HAS_DNSPYTHON = False

# --------------------------------------------------------------------------
# Constants
# --------------------------------------------------------------------------

TABLE = "directory_listings"

EMAIL_RE = re.compile(
    r"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?"
    r"(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$"
)

URL_TIMEOUT = 10.0  # seconds, per spec


def utcnow_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# --------------------------------------------------------------------------
# Backends
# --------------------------------------------------------------------------

class RestBackend:
    """Supabase PostgREST access via stdlib urllib (service_role bypasses RLS)."""

    def __init__(self, base_url: str, service_key: str) -> None:
        self.base = base_url.rstrip("/")
        self.key = service_key

    def _request(self, path: str, method: str = "GET", body=None, prefer: str | None = None):
        url = f"{self.base}/rest/v1{path}"
        headers = {
            "apikey": self.key,
            "Authorization": f"Bearer {self.key}",
            "Content-Type": "application/json",
        }
        if prefer:
            headers["Prefer"] = prefer
        data = json.dumps(body).encode() if body is not None else None
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = resp.read().decode()
        return json.loads(raw) if raw else []

    def fetch_batch(self, limit: int, offset: int) -> list[dict]:
        cols = "id,name,category,url,contact_email,verification_status,bounce_count"
        q = (
            f"/{TABLE}?select={cols}&order=id.asc"
            f"&limit={limit}&offset={offset}"
        )
        return self._request(q)

    def update_row(self, row_id: str, status: str, bounce_inc: int) -> None:
        patch = {
            "verification_status": status,
            "last_verified_at": utcnow_iso(),
        }
        if bounce_inc:
            # PostgREST has no atomic increment on PATCH without RPC; read-modify-write.
            current = self._request(f"/{TABLE}?select=bounce_count&id=eq.{row_id}")
            base = (current[0].get("bounce_count") or 0) if current else 0
            patch["bounce_count"] = base + bounce_inc
        self._request(f"/{TABLE}?id=eq.{row_id}", method="PATCH", body=patch)

    def find_by_email(self, email: str) -> list[dict]:
        enc = urllib.parse.quote(email)
        return self._request(f"/{TABLE}?select=id&contact_email=ilike.{enc}&limit=1")

    def find_by_name_category(self, name: str, category: str) -> list[dict]:
        n = urllib.parse.quote(name)
        c = urllib.parse.quote(category)
        return self._request(
            f"/{TABLE}?select=id&name=ilike.{n}&category=eq.{c}&limit=1"
        )

    def insert_row(self, row: dict) -> None:
        self._request(f"/{TABLE}", method="POST", body=row,
                      prefer="return=minimal")

    def update_row_by_id(self, row_id: str, patch: dict) -> None:
        self._request(f"/{TABLE}?id=eq.{row_id}", method="PATCH", body=patch,
                      prefer="return=minimal")

    def report_rows(self) -> list[dict]:
        # ~83k rows fits comfortably in one PostgREST page with a high limit.
        return self._request(
            f"/{TABLE}?select=category,verification_status,last_verified_at&limit=200000"
        )


class DsnBackend:
    """Direct Postgres access via psycopg2 (optional dependency)."""

    def __init__(self, dsn: str) -> None:
        try:
            import psycopg2  # type: ignore
            import psycopg2.extras  # type: ignore
        except ImportError:
            sys.exit("ERROR: --dsn requires psycopg2 (pip install psycopg2-binary).")
        self._psycopg2 = psycopg2
        self.conn = psycopg2.connect(dsn)
        self.conn.autocommit = True
        self.dict_cur = psycopg2.extras.RealDictCursor

    def fetch_batch(self, limit: int, offset: int) -> list[dict]:
        with self.conn.cursor(cursor_factory=self.dict_cur) as cur:
            cur.execute(
                f"SELECT id, name, category, url, contact_email, verification_status,"
                f" bounce_count FROM {TABLE} ORDER BY id ASC LIMIT %s OFFSET %s",
                (limit, offset),
            )
            return [dict(r) for r in cur.fetchall()]

    def update_row(self, row_id: str, status: str, bounce_inc: int) -> None:
        with self.conn.cursor() as cur:
            cur.execute(
                f"UPDATE {TABLE} SET verification_status=%s, last_verified_at=now(),"
                f" bounce_count=bounce_count+%s WHERE id=%s",
                (status, bounce_inc, row_id),
            )

    def find_by_email(self, email: str) -> list[dict]:
        with self.conn.cursor(cursor_factory=self.dict_cur) as cur:
            cur.execute(
                f"SELECT id FROM {TABLE} WHERE lower(contact_email)=lower(%s) LIMIT 1",
                (email,),
            )
            return [dict(r) for r in cur.fetchall()]

    def find_by_name_category(self, name: str, category: str) -> list[dict]:
        with self.conn.cursor(cursor_factory=self.dict_cur) as cur:
            cur.execute(
                f"SELECT id FROM {TABLE} WHERE lower(name)=lower(%s) AND category=%s LIMIT 1",
                (name, category),
            )
            return [dict(r) for r in cur.fetchall()]

    def insert_row(self, row: dict) -> None:
        cols = ",".join(row.keys())
        with self.conn.cursor() as cur:
            cur.execute(
                f"INSERT INTO {TABLE} ({cols}) VALUES ("
                + ",".join(["%s"] * len(row)) + ")",
                list(row.values()),
            )

    def update_row_by_id(self, row_id: str, patch: dict) -> None:
        sets = ",".join(f"{k}=%s" for k in patch)
        with self.conn.cursor() as cur:
            cur.execute(
                f"UPDATE {TABLE} SET {sets} WHERE id=%s",
                list(patch.values()) + [row_id],
            )

    def report_rows(self) -> list[dict]:
        with self.conn.cursor(cursor_factory=self.dict_cur) as cur:
            cur.execute(
                f"SELECT category, verification_status, last_verified_at FROM {TABLE}"
            )
            return [dict(r) for r in cur.fetchall()]


def make_backend(args) -> RestBackend | DsnBackend:
    if args.dsn:
        return DsnBackend(args.dsn)
    url = os.environ.get("SUPABASE_URL")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    if not url or not key:
        sys.exit(
            "ERROR: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, or pass --dsn."
        )
    return RestBackend(url, key)


# --------------------------------------------------------------------------
# Verification checks
# --------------------------------------------------------------------------

def check_email_syntax(email: str) -> bool:
    return bool(EMAIL_RE.match(email.strip()))


def check_mx(domain: str) -> tuple[bool, str]:
    """Returns (ok, reason). Falls back to 'unchecked' when dnspython is missing."""
    if not HAS_DNSPYTHON:
        return False, "no-dnspython"
    try:
        answers = dns.resolver.resolve(domain, "MX", lifetime=10)
        return (len(list(answers)) > 0), "mx-ok" if answers else "no-mx"
    except Exception as exc:  # NXDOMAIN, NoAnswer, timeout, ...
        return False, f"mx-fail:{type(exc).__name__}"


def check_url_liveness(url: str) -> tuple[bool, str]:
    """HEAD the URL (10s timeout). Returns (ok, reason)."""
    if not url or not url.lower().startswith(("http://", "https://")):
        return False, "bad-url"
    try:
        req = urllib.request.Request(url, method="HEAD",
                                     headers={"User-Agent": "ArtispreneurDirVerify/1.0"})
        with urllib.request.urlopen(req, timeout=URL_TIMEOUT) as resp:
            return (200 <= resp.status < 400), f"http-{resp.status}"
    except urllib.error.HTTPError as exc:
        # A response alone is not proof that the intended page exists.
        return False, f"http-{exc.code}"
    except Exception as exc:
        return False, f"url-fail:{type(exc).__name__}"


def verify_row(row: dict) -> tuple[str, int, list[str]]:
    """Machine checks only, never proof of mailbox delivery or an email bounce.

    valid: supplied email syntax/MX and supplied website HEAD checks passed.
    invalid: malformed email/URL or a missing (404/410) website page.
    unchecked: unavailable/ambiguous DNS or HTTP result, or no inputs.
    Existing bounced records are preserved; this checker cannot establish one.
    The increment is always zero. Bounce counts require actual delivery evidence.
    """
    if row.get("verification_status") == "bounced":
        return "bounced", 0, ["existing-bounce-status-preserved"]
    email = (row.get("contact_email") or "").strip()
    url = (row.get("url") or "").strip()
    notes: list[str] = []
    invalid = False
    uncertain = False

    if email:
        if not check_email_syntax(email):
            invalid = True
            notes.append("email-syntax")
        else:
            mx_ok, reason = check_mx(email.split("@", 1)[1].lower())
            notes.append(reason)
            if not mx_ok:
                uncertain = True

    if url:
        url_ok, reason = check_url_liveness(url)
        notes.append(reason)
        if not url_ok:
            if reason in {"bad-url", "http-404", "http-410"}:
                invalid = True
            else:
                # HEAD refusals, throttling, auth and outages are not bounces.
                uncertain = True

    if not email and not url:
        return "unchecked", 0, ["no-contact-info"]
    if invalid:
        return "invalid", 0, notes
    if uncertain:
        return "unchecked", 0, notes
    return "valid", 0, notes


# --------------------------------------------------------------------------
# Commands
# --------------------------------------------------------------------------

def cmd_verify(args) -> None:
    backend = make_backend(args)
    limit = args.limit
    offset = args.offset
    delay = args.delay
    dry_run = args.dry_run

    if not HAS_DNSPYTHON:
        print("NOTE: dnspython not installed — MX checks will mark rows 'unchecked'.")
        print("      pip install dnspython for full verification.")

    counts = Counter()
    done = 0
    while True:
        rows = backend.fetch_batch(limit, offset)
        if not rows:
            break
        for row in rows:
            status, bounce_inc, notes = verify_row(row)
            counts[status] += 1
            label = f"{row['id']} {row.get('name','')[:40]!r:42} -> {status}"
            if bounce_inc:
                label += f" (+{bounce_inc} bounce)"
            label += f"  [{', '.join(notes)}]"
            if dry_run:
                print(f"DRY-RUN {label}")
            else:
                backend.update_row(str(row["id"]), status, bounce_inc)
                print(label)
            done += 1
            if delay:
                time.sleep(delay)
        offset += len(rows)
        if len(rows) < limit:
            break
    print("Checks do not prove mailbox delivery, contact ownership, or email bounces.")
    print(f"\nChecked {done} rows: " + ", ".join(f"{k}={v}" for k, v in counts.items()))
    if dry_run:
        print("(dry-run: no writes performed)")


def split_city_state(city: str, state: str) -> tuple[str, str]:
    """Handle legacy combined values like 'Yonkers, NY'."""
    if not state and city and "," in city:
        parts = [p.strip() for p in city.rsplit(",", 1)]
        if len(parts[1]) <= 3:  # looks like a state code
            return parts[0], parts[1]
    return city, state


def parse_genre(raw: str) -> list[str]:
    if not raw:
        return []
    return [g.strip() for g in re.split(r"[;|]", raw) if g.strip()]


def cmd_ingest(args) -> None:
    backend = make_backend(args)
    source_default = args.source
    inserted = updated = skipped = 0

    with open(args.csv, newline="", encoding="utf-8-sig") as fh:
        reader = csv.DictReader(fh)
        required = {"name", "category"}
        missing = required - set(reader.fieldnames or [])
        if missing:
            sys.exit(f"ERROR: CSV missing required columns: {sorted(missing)}")
        for i, r in enumerate(reader, start=2):
            name = (r.get("name") or "").strip()
            category = (r.get("category") or "").strip()
            if not name or not category:
                skipped += 1
                continue
            email = (r.get("contact_email") or "").strip() or None
            city, state = split_city_state((r.get("city") or "").strip(),
                                          (r.get("state") or "").strip())
            row = {
                "name": name,
                "category": category,
                "city": city or None,
                "state": state or None,
                "genre": parse_genre(r.get("genre") or ""),
                "url": (r.get("url") or "").strip() or None,
                "contact_email": email,
                "description": (r.get("description") or "").strip() or None,
                "source": (r.get("source") or "").strip() or source_default or "csv-ingest",
                # New ingests start unverified; the verify pass stamps these.
                "verification_status": "unchecked",
            }

            existing = None
            if email:
                found = backend.find_by_email(email)
                existing = found[0] if found else None
            if not existing:
                found = backend.find_by_name_category(name, category)
                existing = found[0] if found else None

            if existing:
                row.pop("verification_status")  # don't reset status on updates
                backend.update_row_by_id(str(existing["id"]), row)
                updated += 1
            else:
                backend.insert_row(row)
                inserted += 1
            if (inserted + updated) % 500 == 0:
                print(f"  ... {inserted} inserted, {updated} updated")

    print(f"Ingest complete: {inserted} inserted, {updated} updated, {skipped} skipped.")


def cmd_report(args) -> None:
    backend = make_backend(args)
    rows = backend.report_rows()

    per_cat: dict[str, Counter] = defaultdict(Counter)
    last_seen: dict[str, str] = {}
    for r in rows:
        cat = r.get("category") or "(none)"
        status = r.get("verification_status") or "unchecked"
        per_cat[cat][status] += 1
        lv = r.get("last_verified_at")
        if lv and (cat not in last_seen or str(lv) > last_seen[cat]):
            last_seen[cat] = str(lv)

    total = sum(sum(c.values()) for c in per_cat.values())
    print(f"{'category':28} {'total':>7} {'valid':>7} {'invalid':>8} {'bounced':>8} "
          f"{'unchecked':>10} {'%valid':>7}  last_verified_at")
    print("-" * 110)
    for cat in sorted(per_cat):
        c = per_cat[cat]
        t = sum(c.values())
        pct = (c["valid"] / t * 100) if t else 0.0
        print(f"{cat[:28]:28} {t:>7} {c['valid']:>7} {c['invalid']:>8} "
              f"{c['bounced']:>8} {c['unchecked']:>10} {pct:>6.1f}%  "
              f"{last_seen.get(cat, '-')}")
    print("-" * 110)
    grand_valid = sum(c["valid"] for c in per_cat.values())
    print(f"{'TOTAL':28} {total:>7} {grand_valid:>7} "
          f"{(grand_valid/total*100) if total else 0:>6.1f}% valid overall")


# --------------------------------------------------------------------------
# CLI
# --------------------------------------------------------------------------

def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        description="Artispreneur directory data-health tool (verify / ingest / report)."
    )
    p.add_argument("--dsn", default=None,
                   help="Postgres connection URL (needs psycopg2). "
                        "Default: SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY via REST.")

    sub = p.add_subparsers(dest="command", required=True)

    v = sub.add_parser("verify", help="Rolling verification pass over directory_listings.")
    v.add_argument("--limit", type=int, default=500,
                   help="Batch size per fetch (default 500).")
    v.add_argument("--offset", type=int, default=0,
                   help="Starting offset — resume interrupted passes here (default 0).")
    v.add_argument("--delay", type=float, default=0.2,
                   help="Seconds to sleep between rows (default 0.2).")
    v.add_argument("--dry-run", action="store_true",
                   help="Print actions without writing to the database.")
    v.set_defaults(func=cmd_verify)

    g = sub.add_parser("ingest", help="Load directory rows from a CSV file.")
    g.add_argument("csv", help="CSV file path.")
    g.add_argument("--source", default=None,
                   help="Default source label for rows missing one.")
    g.set_defaults(func=cmd_ingest)

    r = sub.add_parser("report", help="Machine-check health report by category.")
    r.set_defaults(func=cmd_report)

    return p


def main() -> None:
    socket.setdefaulttimeout(15)
    args = build_parser().parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
