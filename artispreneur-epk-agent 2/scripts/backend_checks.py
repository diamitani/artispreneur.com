#!/usr/bin/env python3
"""Deterministic backend checks for the EPK automation (n8n workflows + Python service + Supabase SQL).
Mirrors the jev-backend-qa check set, tuned for this stack. Standard library only.

Usage:  python scripts/backend_checks.py --repo automation/n8n [--json-out findings.json]
Exit:   0 clean · 1 findings (non-secret) · 2 secret found (stop and report; don't audit around a leak)

Checks
  secret_in_code         API keys, JWTs, service-role keys, private keys (template placeholders skipped)
  webhook_without_auth   n8n Webhook node with authentication = none
  sql_table_without_rls  CREATE TABLE without ENABLE ROW LEVEL SECURITY
  unbounded_select       Supabase/PostgREST reads without limit or filter
  route_without_auth     FastAPI route that never checks the service key (tripwire; /health is public by design)
  private_host_unblocked service fetches user URLs without a private-host / https guard
  hardcoded_model        model id hard-coded in workflow or code (should come from config/env)
  bare_except_swallow    `except: pass` / `except Exception: pass` hiding failures
  http_url               plain http:// endpoints in config
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

SECRET = re.compile(r"(sk-ant-[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9]{32,}|sk_live_[A-Za-z0-9]{16,}|AKIA[0-9A-Z]{16}|"
                    r"eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}|-----BEGIN (RSA |EC )?PRIVATE KEY-----|"
                    r"AIza[0-9A-Za-z_-]{35}|fc-[a-f0-9]{32})")
PLACEHOLDER = re.compile(r"(xxx|\.\.\.|<redacted>|your_|YOUR_|changeme|__SET_|example)", re.I)
MODEL = re.compile(r"\b(claude-[a-z0-9.-]+-\d{8}|gpt-4[a-z0-9.-]*|gpt-5[a-z0-9.-]*|gemini-[0-9.]+-[a-z-]+)\b")
TEXT = {".py", ".js", ".ts", ".json", ".sql", ".md", ".yml", ".yaml", ".toml", ".env", ".txt", ".sh", ""}


def scan(repo: Path) -> list[dict]:
    out = []

    def add(check, path, line, msg, sev_hint):
        out.append({"check": check, "file": str(path.relative_to(repo)), "line": line, "message": msg, "severity_hint": sev_hint})

    for p in sorted(repo.rglob("*")):
        if not p.is_file() or p.suffix not in TEXT or "node_modules" in p.parts or p.stat().st_size > 2_000_000:
            continue
        try:
            txt = p.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        lines = txt.splitlines()
        for n, ln in enumerate(lines, 1):
            m = SECRET.search(ln)
            if m and not PLACEHOLDER.search(ln):
                add("secret_in_code", p, n, "Possible secret (value not shown)", 10)
            if p.suffix != ".md":
                if MODEL.search(ln) and "test" not in p.name and p.name != "backend_checks.py":
                    add("hardcoded_model", p, n, f"Hard-coded model id '{MODEL.search(ln).group(0)}'; move to config/env", 3)
                if re.search(r"[\"']http://(?!localhost|127\.0\.0\.1)", ln) and not re.search(r"startswith|scheme|reason|http://\"\)", ln):
                    add("http_url", p, n, "Plain http:// URL", 4)
            if p.suffix == ".py" and re.match(r"\s*except(\s+Exception)?\s*:\s*pass\b", ln):
                add("bare_except_swallow", p, n, "Exception swallowed silently", 4)

        if p.suffix == ".json" and '"nodes"' in txt:
            try:
                wf = json.loads(txt)
            except json.JSONDecodeError:
                continue
            for node in wf.get("nodes", []):
                if node.get("type") == "n8n-nodes-base.webhook":
                    auth = (node.get("parameters") or {}).get("authentication", "none")
                    if auth in ("none", None):
                        add("webhook_without_auth", p, 0, f"Webhook '{node.get('name')}' has no authentication", 8)
                if node.get("type", "").endswith("supabase") or "supabase" in node.get("type", "").lower():
                    params = json.dumps(node.get("parameters") or {})
                    if '"operation": "getAll"' in params and '"limit"' not in params and '"filters"' not in params and '"returnAll": true' in params:
                        add("unbounded_select", p, 0, f"Supabase node '{node.get('name')}' returns all rows", 5)

        if p.suffix == ".sql":
            for t in re.findall(r"create\s+table\s+(?:if\s+not\s+exists\s+)?([a-z_\.]+)", txt, re.I):
                if not re.search(rf"alter\s+table\s+{re.escape(t)}\s+enable\s+row\s+level\s+security", txt, re.I):
                    add("sql_table_without_rls", p, 0, f"Table {t} has no RLS", 8)

        if p.suffix == ".py" and ("FastAPI" in txt or "@app." in txt):
            routes = re.findall(r"@app\.(get|post|put|delete|patch)\(\s*[\"']([^\"']+)", txt)
            guarded = bool(re.search(r"(X-EPK-Key|EPK_SERVICE_KEY|Depends\()", txt))
            for verb, route in routes:
                if route != "/health" and not guarded:
                    add("route_without_auth", p, 0, f"{verb.upper()} {route} has no auth check", 7)
            if re.search(r"httpx|requests|urllib", txt) and not re.search(r"(private|is_private|ipaddress|ALLOWED_HOSTS|allow_hosts|https://)", txt):
                add("private_host_unblocked", p, 0, "Fetches URLs without a private-host/https guard", 7)
    return out


if __name__ == "__main__":
    a = sys.argv
    if "--repo" not in a:
        sys.exit(__doc__)
    repo = Path(a[a.index("--repo") + 1]).resolve()
    res = scan(repo)
    if "--json-out" in a:
        Path(a[a.index("--json-out") + 1]).write_text(json.dumps(res, indent=2))
    print(json.dumps({"repo": str(repo), "findings": res, "count": len(res)}, indent=2))
    sys.exit(2 if any(f["check"] == "secret_in_code" for f in res) else (1 if res else 0))
