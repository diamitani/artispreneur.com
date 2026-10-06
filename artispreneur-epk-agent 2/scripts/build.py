#!/usr/bin/env python3
"""One command, whole run: FLOW (stages 1-5 + gates G1-G6) -> PLAN (One Must Act) -> RENDER (4 views, 4 PDFs)
-> BRIEF + CSV -> G7 + JUDGE (Jev QA) -> state, response.

Usage:
  python scripts/build.py examples/pat-dia/submission.json --out output/pat-dia [--inspect] [--no-pdf]
                          [--theme artispreneur|noir] [--check-links] [--prev output/<slug>_qa.json]

Exit: 0 ready (G1-G7 pass, Jev PASS) · 1 ready with WARN · 2 BLOCK / needs_review / failed · 3 needs_input (nothing
rendered unless the submission sets allow_draft: true, which renders a watermarked preview).

Files (slug = {artist}_{id8}):
  the 7-file contract: _epk.html (4 views) · _booking.pdf · _media.pdf · _brand.pdf · _general.pdf · _brief.md · _discography.csv
  plus: _state.json (epk.v1) · _plan.yaml · _qa.json · _response.yaml  (inspect/ with --inspect)
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from brief_md import brief
from discography_csv import write as write_csv
from epk_lib import cfg, dump, load
from flow import run as flow_run
from jev_qa import adjudicate
from plan import build_plan, to_yaml
from qa_check import run as qa_run
from render import render_all
from score import readiness


def main(argv) -> int:
    if len(argv) < 2:
        sys.exit(__doc__)
    src = Path(argv[1]).resolve()
    sub = load(src)
    if "--theme" in argv:
        sub["theme"] = argv[argv.index("--theme") + 1]
    st = flow_run(sub, src.parent)
    out = Path(argv[argv.index("--out") + 1]) if "--out" in argv else Path("output") / st["slug"]
    out.mkdir(parents=True, exist_ok=True)
    P = lambda s: out / f"{st['slug']}_{s}"  # noqa: E731

    plan = build_plan(st)
    P("plan.yaml").write_text("# One Must Act plan · Artispreneur EPK Agent\n" + to_yaml(plan) + "\n", encoding="utf-8")
    ready = readiness(st)

    if plan["decision"] == "stop":
        st["gates"]["G7"] = "not_run"
        dump(st, P("state.json"))
        resp = {"event": st["status"], "slug": st["slug"], "gates": st["gates"],
                "missing": [o["message"] for o in st["open_items"] if o.get("blocking")],
                "next_actions": ready["next_actions"], "artifacts": {"state": str(P("state.json")), "plan": str(P("plan.yaml"))},
                "note": "Run stopped at a gate. Nothing was rendered. Set allow_draft: true to see a watermarked preview."}
        P("response.yaml").write_text(to_yaml(resp) + "\n", encoding="utf-8")
        print(to_yaml(resp))
        return 3

    info = render_all(st, out, src.parent, pdf="--no-pdf" not in argv)
    P("brief.md").write_text(brief(st, plan, ready, None), encoding="utf-8")  # first pass so G7 sees the file
    write_csv(st, P("discography.csv"))
    raw = qa_run(out, st, "--inspect" in argv, "--check-links" in argv)
    prev = load(argv[argv.index("--prev") + 1]).get("jev") if "--prev" in argv else None
    jev = adjudicate(raw, prev)
    g7_fail = [f for f in raw["findings"] if f["gate"] == "G7" and f["check"] in ("missing_file", "hex_outside_tokens", "low_contrast", "horizontal_scroll", "pdf_too_long", "unsafe_link", "missing_alt", "secret")]
    st["gates"]["G7"] = "fail" if g7_fail else "pass"
    st["g7_note"] = "; ".join(f["message"] for f in g7_fail[:3]) or ("7 files, tokens, contrast, 390 px, PDF pages checked" + ("" if "--check-links" in argv else "; links not checked"))
    if st["gates"]["G7"] == "fail":
        st["status"] = "failed"
    elif st["status"] == "building":
        st["status"] = "ready" if jev["verdict"] in ("PASS", "WARN") else "needs_review"
    if "--no-pdf" in argv:
        st["status"] = st["status"] if st["status"] != "ready" else "needs_review"
    st["artifacts"] = {"html": str(P("epk.html")), "pdf": info["pdf"], "brief": str(P("brief.md")), "csv": str(P("discography.csv"))}
    for v, p in info["view_html"].items():  # per-view HTML were only needed for print + 390 px checks
        Path(p).unlink(missing_ok=True)
    P("brief.md").write_text(brief(st, plan, ready, jev), encoding="utf-8")
    dump(st, P("state.json"))
    qa = {"status": st["status"], "gates": st["gates"], "verdict": jev["verdict"], "readiness": ready, "pdf_pages": info["pages"],
          "jev": jev, "inspect_images": raw.get("inspect_images", []), "not_checked": raw.get("not_checked", [])}
    dump(qa, P("qa.json"))
    resp = {
        "event": {"ready": "ready", "needs_input": "needs_input", "needs_review": "needs_review", "failed": "failed"}.get(st["status"], st["status"]),
        "slug": st["slug"], "version": st["version"], "status": st["status"], "preview_only": st["status"] != "ready",
        "gates": st["gates"], "verdict": jev["verdict"],
        "readiness": {v: f"{r['score']} {r['tier']}" + ("" if r["audience_requirement_met"] else " (audience requirement not met)") for v, r in ready["views"].items()},
        "foundation_W": ready["foundation_W"],
        "engagement": e if (e := {"score": st["engagement"]["score"], "tier": st["engagement"]["tier_label"]}) else None,
        "sound_summary": st["sound"]["one_liner"] or "hidden",
        "next_actions": ready["next_actions"],
        "blocking": [o["message"] for o in st["open_items"] if o.get("blocking")],
        "qa": {"blockers": [b["message"] for b in jev["blockers"]], "warnings": [w["message"] for w in jev["warnings"] + jev["minors"]], "not_checked": raw.get("not_checked", [])},
        "artifacts": {"html": str(P("epk.html")), **{f"pdf_{v}": p for v, p in info["pdf"].items()}, "brief": str(P("brief.md")), "csv": str(P("discography.csv")),
                      "state": str(P("state.json")), "plan": str(P("plan.yaml")), "qa": str(P("qa.json"))},
        "approval_needed": ["publish / public share link", "emailing anyone", "deploy to artistepks.com"],
    }
    P("response.yaml").write_text(to_yaml(resp) + "\n", encoding="utf-8")
    print(to_yaml(resp))
    if st["status"] == "ready":
        return 0 if jev["verdict"] == "PASS" else 1
    return 3 if st["status"] == "needs_input" else 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))
