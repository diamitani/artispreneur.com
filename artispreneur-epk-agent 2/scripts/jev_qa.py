#!/usr/bin/env python3
"""Jev-style adjudication for EPK QA findings: 4-question battery -> calibrated BLOCK / WARN / PASS.

Usage:
  python scripts/jev_qa.py qa_raw.json [--prev previous_qa.json] [--json out.json]
  python scripts/jev_qa.py backend_findings.json --backend      (output of backend_checks.py --json-out)
  (qa_raw.json is the output of qa_check.py; build.py calls this for you)

Battery per finding (same shape as jev-backend-qa):
  real_risk   boolean -> p(risk) 0..1
  severity    0..10
  fix_owner   data | copy | design | render | artist
  false_pos   boolean -> p(false positive) 0..1

Who judges (first available wins):
  1. EPK_JEV_BRIDGE  - URL of a Jev bridge (e.g. typesafe-ai/jev experimental_evaluate behind an AI gateway).
                       POST {"questions":[...]} -> {"answers":[{"id","real_risk_p","severity","fix_owner","false_positive_p"}]}
  2. EPK_QA_MODEL + EPK_QA_ENDPOINT (+ EPK_QA_API_KEY) - any OpenAI-compatible chat endpoint, ONE batched call.
  3. Deterministic priors below (always computed; used alone when no judge is configured).
If a judge is configured but unreachable, verdict = UNADJUDICATED and priors_verdict is reported alongside.

Guardrail: a model may raise severity but can never clear a HARD_BLOCK class.
Exit: 0 PASS · 1 WARN / UNADJUDICATED · 2 BLOCK
"""
from __future__ import annotations

import json
import os
import sys
import urllib.request
from pathlib import Path

# check -> (p_risk, severity, p_false_positive)
PRIORS = {
    "secret": (1.0, 10, 0.0), "private_data": (1.0, 10, 0.0), "placeholder_email": (0.95, 9, 0.02),
    "missing_email": (0.95, 9, 0.02), "unsourced_number": (0.85, 8, 0.1), "placeholder": (0.9, 8, 0.05),
    "unescaped_markup": (0.8, 8, 0.1), "missing_name": (0.9, 8, 0.0), "missing_genre": (0.8, 7, 0.0),
    "zero_number": (0.85, 7, 0.05), "pdf_too_long": (0.7, 6, 0.0), "low_contrast": (0.65, 6, 0.05),
    "unsafe_link": (0.6, 6, 0.1), "insecure_image": (0.6, 6, 0.1), "horizontal_scroll": (0.6, 5, 0.05),
    "missing_alt": (0.5, 4, 0.05), "no_reduced_motion": (0.5, 4, 0.0), "no_print_css": (0.55, 5, 0.0),
    "missing_lang": (0.45, 3, 0.0), "missing_meta": (0.45, 3, 0.0), "missing_og": (0.42, 3, 0.0),
    "missing_skip": (0.45, 3, 0.0), "filler_word": (0.45, 3, 0.2), "weak_cta": (0.45, 3, 0.1),
    "email_unconfirmed": (0.42, 3, 0.0), "thin_ticker": (0.4, 2, 0.0), "missing_photo": (0.7, 6, 0.0),
    "missing_file": (1.0, 9, 0.0), "hex_outside_tokens": (0.6, 5, 0.05), "footer_missing": (0.5, 4, 0.0),
    # backend checks (scripts/backend_checks.py)
    "secret_in_code": (1.0, 10, 0.05), "webhook_without_auth": (0.85, 8, 0.05), "sql_table_without_rls": (0.85, 8, 0.05),
    "route_without_auth": (0.6, 7, 0.3), "private_host_unblocked": (0.7, 7, 0.2), "unbounded_select": (0.55, 5, 0.2),
    "hardcoded_model": (0.45, 3, 0.1), "http_url": (0.5, 4, 0.2), "bare_except_swallow": (0.45, 4, 0.2),
}
HARD_BLOCK_BACKEND = {"secret_in_code"}
HARD_BLOCK = {"secret", "private_data", "placeholder_email", "missing_email", "unsourced_number", "secret_in_code", "missing_file"}
OWNERS = {"data", "copy", "design", "render", "artist"}


def _fid(f):
    return f"{f['gate']}:{f['check']}:{f.get('evidence', '')[:40]}"


def priors(findings):
    out = []
    for f in findings:
        p, s, fp = PRIORS.get(f["check"], (0.5, 5, 0.1))
        if "test" in str(f.get("where", "")).lower() and f["check"] in ("http_url", "secret_in_code", "hardcoded_model"):
            fp = max(fp, 0.8)  # fixtures that deliberately contain bad input
        out.append({"id": _fid(f), **f, "real_risk_p": p, "severity": s, "fix_owner": f.get("owner") if f.get("owner") in OWNERS else "render",
                    "false_positive_p": fp, "judge": "priors"})
    return out


def _battery(items):
    return [{"id": i["id"], "finding": i["message"], "evidence": i.get("evidence", ""), "gate": i["gate"],
             "questions": ["Is this a real risk for a booker/editor/brand reading the kit? (p 0-1)",
                           "Severity 0-10 (10 = fabricated fact, leaked private data, broken contact)",
                           "Fix owner: data | copy | design | render | artist",
                           "Is this a false positive? (p 0-1)"]} for i in items]


def _post(url, body, headers):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"Content-Type": "application/json", **headers})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode())


def judge(items):
    """Return (answers_by_id, mode, error)."""
    if not items:
        return {}, "none-needed", None
    bridge = os.environ.get("EPK_JEV_BRIDGE")
    model, endpoint = os.environ.get("EPK_QA_MODEL"), os.environ.get("EPK_QA_ENDPOINT")
    try:
        if bridge:
            res = _post(bridge, {"questions": _battery(items)}, {})
            return {a["id"]: a for a in res.get("answers", [])}, "jev-bridge", None
        if model and endpoint:
            prompt = ("You are a QA adjudicator for music press kits. For each finding answer the 4 questions. "
                      "Reply with JSON only: {\"answers\":[{\"id\":str,\"real_risk_p\":0-1,\"severity\":0-10,"
                      "\"fix_owner\":\"data|copy|design|render|artist\",\"false_positive_p\":0-1}]}\n\n"
                      + json.dumps(_battery(items)))
            hdr = {"Authorization": f"Bearer {os.environ['EPK_QA_API_KEY']}"} if os.environ.get("EPK_QA_API_KEY") else {}
            res = _post(endpoint, {"model": model, "temperature": 0, "response_format": {"type": "json_object"},
                                   "messages": [{"role": "user", "content": prompt}]}, hdr)
            content = res["choices"][0]["message"]["content"]
            return {a["id"]: a for a in json.loads(content).get("answers", [])}, f"model:{model}", None
    except Exception as e:  # judge configured but unreachable
        return {}, "unreachable", f"{type(e).__name__}: {e}"
    return {}, "priors", None


def merge(items, answers):
    for i in items:
        a = answers.get(i["id"])
        if not a:
            continue
        p = float(a.get("real_risk_p", i["real_risk_p"]))
        s = float(a.get("severity", i["severity"]))
        fp = float(a.get("false_positive_p", i["false_positive_p"]))
        if i["check"] in HARD_BLOCK:  # guardrail: a judge may raise, never clear, a hard block
            p, s, fp = max(p, i["real_risk_p"]), max(s, i["severity"]), min(fp, i["false_positive_p"])
        i.update(real_risk_p=round(p, 2), severity=round(s, 1), false_positive_p=round(fp, 2), judge="adjudicator",
                 fix_owner=a.get("fix_owner") if a.get("fix_owner") in OWNERS else i["fix_owner"])
    return items


def verdict(items):
    confirmed = [i for i in items if i["false_positive_p"] < 0.5 and i["real_risk_p"] >= 0.40]
    if any(i["check"] in HARD_BLOCK for i in confirmed):
        return "BLOCK", "hard-block class present (fabricated/unsourced fact, private data, secret or broken contact)"
    if any(i["real_risk_p"] >= 0.75 and i["severity"] >= 7 for i in confirmed):
        return "BLOCK", "a confirmed finding with p(risk) >= 0.75 and severity >= 7"
    if len([i for i in confirmed if i["real_risk_p"] >= 0.60]) >= 3:
        return "BLOCK", "3+ confirmed findings with p(risk) >= 0.60"
    if any(0.40 <= i["real_risk_p"] < 0.75 for i in confirmed):
        return "WARN", "confirmed findings with 0.40 <= p(risk) < 0.75"
    return "PASS", "no confirmed findings above threshold"


def adjudicate(qa_raw: dict, prev: dict | None = None) -> dict:
    items = priors(qa_raw.get("findings", []))
    pv, _ = verdict([dict(i) for i in items])
    answers, mode, err = judge(items)
    items = merge(items, answers)
    v, why = verdict(items)
    if mode == "unreachable":
        v, why = "UNADJUDICATED", f"judge unreachable ({err}); findings are candidates. Priors verdict: {pv}"
    log = []
    if prev:
        before = {i["id"] for i in prev.get("adjudicated", [])}
        now = {i["id"] for i in items}
        log = [{"closed": sorted(before - now), "still_open": sorted(before & now), "new": sorted(now - before)}]
    by = lambda lo, hi: [i for i in items if lo <= i["severity"] < hi and i["false_positive_p"] < 0.5]  # noqa: E731
    return {
        "verdict": v, "reason": why, "judge": mode, "priors_verdict": pv,
        "blockers": [i for i in items if i["check"] in HARD_BLOCK or (i["real_risk_p"] >= 0.75 and i["severity"] >= 7)],
        "warnings": by(4, 7), "minors": by(0, 4),
        "adjudicated": items, "checked": qa_raw.get("checked", []), "not_checked": qa_raw.get("not_checked", []),
        "reverification_log": log,
        "statement": "Verified: " + ", ".join(qa_raw.get("checked", [])) + (". Not checked: " + ", ".join(qa_raw["not_checked"]) if qa_raw.get("not_checked") else ""),
    }


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    a = sys.argv
    raw = json.loads(Path(a[1]).read_text())
    if "--backend" in a:  # backend_checks.py output -> standard finding shape
        raw = {"findings": [{"gate": "B", "check": f["check"], "message": f["message"], "owner": "render",
                             "evidence": f"{f['file']}:{f['line']}", "where": f["file"]} for f in (raw if isinstance(raw, list) else raw.get("findings", []))],
               "checked": ["secrets", "webhook auth", "RLS", "route auth", "private-host guard", "unbounded reads", "model ids", "http urls", "swallowed exceptions"],
               "not_checked": ["live n8n import", "live Supabase", "live smoke of webhooks"]}
    prev = json.loads(Path(a[a.index("--prev") + 1]).read_text()) if "--prev" in a else None
    res = adjudicate(raw, prev)
    out = json.dumps(res, indent=2)
    if "--json" in a:
        Path(a[a.index("--json") + 1]).write_text(out)
    print(out)
    sys.exit({"PASS": 0, "WARN": 1, "UNADJUDICATED": 1, "BLOCK": 2}[res["verdict"]])
