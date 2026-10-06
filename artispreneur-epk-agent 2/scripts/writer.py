#!/usr/bin/env python3
"""The Writer: the ONLY step where a model writes words (spec §Stage 2, determinism rules 3-4).

Usage:
  python scripts/writer.py submission.json --prompt [--failures out/<slug>_qa.json] > writer_prompt.md
      Print the exact prompt (slot plan + facts + rules + JSON schema). Paste it into ANY model
      (or let the harness model answer it), save the JSON reply to a file, then:
  python scripts/writer.py submission.json --save reply.json [--model <model id>]
      Validate the reply against the plan (Gate G3 audit) and cache it by plan_hash in cache/writer/.
      The next build reuses it with zero new model calls. Failing replies are kept in cache/writer/rejected/.
  python scripts/writer.py submission.json --call
      Call an OpenAI-compatible endpoint once (EPK_WRITER_ENDPOINT, EPK_WRITER_MODEL, EPK_WRITER_API_KEY),
      temperature 0, JSON mode, then validate + cache. Skipped if the cache already has this plan_hash.

Cache rule: same plan hash (facts + slot plan + prompt version) -> cached copy, never a new call.
Retries: up to 3 per plan_hash (config bio.max_retries); then the run stays needs_review.
"""
from __future__ import annotations

import json
import os
import sys
import urllib.request
from pathlib import Path

from epk_lib import cfg, load
from flow import CACHE, run
from stage2_bio import audit

SCHEMA = {
    "plan_hash": "<copy from the plan>", "model": "<your model id>", "prompt_version": "writer_v1",
    "bio": {"short": [{"slot": "S1", "text": "One or more sentences.", "fact_ids": ["f_001"]}],
            "standard": [{"slot": "S1", "text": "…", "fact_ids": ["f_001"]}],
            "long": [{"slot": "S1", "text": "…", "fact_ids": ["f_001"]}]},
    "tagline": {"text": "≤ 15 words", "fact_ids": ["f_…"]},
    "one_line_pitch": {"text": "≤ 25 words", "fact_ids": ["f_…"]},
}


def prompt(state: dict, failures: list[str] | None = None) -> str:
    plan = state["plan"]
    B = cfg()["bio"]
    lines = [
        "# Writer task · Artispreneur EPK (prompt " + plan["prompt_version"] + ")",
        "",
        "You write the bio slots for an electronic press kit. Code has already decided every fact, number and order.",
        "Write ONLY with the facts below. Reply with JSON ONLY, matching the schema at the end. Temperature 0.",
        "",
        "## Rules (the audit rejects any violation)",
        "- Third person. Past tense for history, present tense for the sound. Brand voice: expert mentor — confident, specific, plain.",
        f"- Word counts: short {plan['lengths']['short']['range']}, standard {plan['lengths']['standard']['range']}, long {plan['lengths']['long']['range']} (total per length). Tagline ≤ {B['tagline_max']} words, one-line pitch ≤ {B['one_line_pitch_max']} words.",
        "- Every entry cites the fact ids it uses in `fact_ids`. A sentence with no fact is rejected.",
        "- Every number must equal a cited fact value exactly. Dates are written like 'Mar 30, 2024'. No other date formats, no full month names.",
        "- Text in quotation marks must be an exact cited fact (a title or the artist's stated words). No invented quotes.",
        "- Banned: " + ", ".join(B["banned"]) + "; superlatives without a source; emoji; exclamation marks.",
        "- The artist statement and stated facts are the artist's own words: paraphrase into third person, cite their ids, don't add claims.",
        "- Sound Summary™ facts are analysis: phrase them as measured ('measures as', 'reads as'), never as the artist's claim.",
        "- Leave out anything not in the facts. Don't hedge (no 'reportedly', 'possibly').",
        f"- Storyline angle: **{plan['storyline']['angle']}** (lead with: {plan['storyline']['lead']}). Beats in order: Origin → Tension → Proof → Mission.",
        f"- Pronouns: {plan.get('pronouns') or 'not given — use the artist name instead of pronouns'}.",
        "",
        "## Slot plan",
    ]
    for ln, spec in plan["lengths"].items():
        lines.append(f"### {ln} (target {spec['target']} words, allowed {spec['range'][0]}-{spec['range'][1]})")
        for s in spec["slots"]:
            lines.append(f"- {s['id']} (~{s['words']} words): {s['rule']}. Facts: {', '.join(s['fact_ids']) or 'none (skip slot)'}")
    lines += [f"- tagline: facts {', '.join(plan['tagline']['fact_ids'])}", f"- one_line_pitch: facts {', '.join(plan['one_line_pitch']['fact_ids'])}",
              "", "## Beats → facts", *[f"- {k}: {', '.join(v)}" for k, v in plan["beats"].items()], "", "## Facts (id · key · value · source)"]
    for f in plan["facts"]:
        lines.append(f"- {f['id']} · {f['key']} · {json.dumps(f['value'], ensure_ascii=False)} · {f['source']}" + ("" if f.get("confirmed", True) else " · UNCONFIRMED: do not use"))
    if failures:
        lines += ["", "## Your last reply failed the audit. Fix exactly these:", *[f"- {x}" for x in failures]]
    lines += ["", "## Reply schema (JSON only)", "```json", json.dumps({**SCHEMA, "plan_hash": plan["plan_hash"]}, indent=2, ensure_ascii=False), "```"]
    return "\n".join(lines)


def save(state: dict, reply: dict, model: str | None) -> dict:
    from facts import Ledger
    plan = state["plan"]
    L = Ledger()
    L.facts = state["facts"]
    L._by_key = {f["key"]: f["id"] for f in state["facts"]}
    reply = {**reply, "plan_hash": reply.get("plan_hash") or plan["plan_hash"], "prompt_version": plan["prompt_version"]}
    if model:
        reply["model"] = model
    res = audit(reply, plan, L)
    CACHE.mkdir(parents=True, exist_ok=True)
    if res["status"] == "pass":
        (CACHE / f"{plan['plan_hash']}.json").write_text(json.dumps(reply, indent=2, ensure_ascii=False))
    else:
        rej = CACHE / "rejected"
        rej.mkdir(exist_ok=True)
        n = len(list(rej.glob(f"{plan['plan_hash']}_*.json"))) + 1
        (rej / f"{plan['plan_hash']}_{n}.json").write_text(json.dumps({"reply": reply, "audit": res}, indent=2, ensure_ascii=False))
        res["attempt"] = n
        res["retries_left"] = max(0, cfg()["bio"]["max_retries"] - n)
    return res


def call(state: dict) -> dict:
    if (CACHE / f"{state['plan']['plan_hash']}.json").exists():
        return {"status": "cached", "plan_hash": state["plan"]["plan_hash"]}
    ep, model = os.environ.get("EPK_WRITER_ENDPOINT"), os.environ.get("EPK_WRITER_MODEL")
    if not (ep and model):
        sys.exit("Set EPK_WRITER_ENDPOINT and EPK_WRITER_MODEL (and EPK_WRITER_API_KEY), or use --prompt / --save.")
    failures = None
    for attempt in range(cfg()["bio"]["max_retries"]):
        body = {"model": model, "temperature": 0, "response_format": {"type": "json_object"},
                "messages": [{"role": "user", "content": prompt(state, failures)}]}
        hdr = {"Content-Type": "application/json"}
        if os.environ.get("EPK_WRITER_API_KEY"):
            hdr["Authorization"] = f"Bearer {os.environ['EPK_WRITER_API_KEY']}"
        req = urllib.request.Request(ep, data=json.dumps(body).encode(), headers=hdr)
        with urllib.request.urlopen(req, timeout=120) as r:
            content = json.loads(r.read().decode())["choices"][0]["message"]["content"]
        res = save(state, json.loads(content), model)
        if res["status"] == "pass":
            return res
        failures = res["failures"]
    return res


if __name__ == "__main__":
    a = sys.argv
    if len(a) < 3:
        sys.exit(__doc__)
    src = Path(a[1]).resolve()
    st = run(load(src), src.parent)
    if "--prompt" in a:
        fails = None
        if "--failures" in a:
            q = json.loads(Path(a[a.index("--failures") + 1]).read_text())
            fails = (q.get("gate_detail") or {}).get("G3", {}).get("failures") or q.get("G3", {}).get("failures")
        print(prompt(st, fails))
    elif "--save" in a:
        res = save(st, json.loads(Path(a[a.index("--save") + 1]).read_text()), a[a.index("--model") + 1] if "--model" in a else None)
        print(json.dumps(res, indent=2))
        sys.exit(0 if res["status"] == "pass" else 1)
    elif "--call" in a:
        print(json.dumps(call(st), indent=2))
