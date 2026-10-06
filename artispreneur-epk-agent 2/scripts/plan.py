#!/usr/bin/env python3
"""One Must Act plan for an EPK run, written from the epk.v1 state BEFORE render (build.py calls it).

Usage:  python scripts/plan.py state.json [--out plan.yaml]
Exit:   0 = W is 1 and no blocking gate (build) · 3 = needs_input / needs_review (draft only if allow_draft)

  100  = every requested view >= 90 (Label-Grade) with its audience requirement, gates G1-G7 pass, Jev verdict PASS
  1    = the 5 foundation items (score.py) — you cannot multiply a fraction
  2-99 = multipliers; those below 1 (insufficient engagement, hidden Sound Summary, files below spec,
         unconfirmed or conflicting facts) are REJECTED: hidden from the kit, listed as open items
  0    = the honest audit of today's state (facts, gates, open items)
Format: references/one-must-act-plan.md
"""
from __future__ import annotations

import sys
from pathlib import Path

from epk_lib import load
from score import readiness

WHY = {
    "Identity + confirmed booking email": ("Bookers must know who, what sound, and how to reach a real inbox", "name, type, genres, city set; email confirmed by link click"),
    "Press photo": ("A booker decides in seconds; no photo reads as not ready", "landscape photo, 2400x1350px or larger"),
    "Latest release": ("Proves the artist is active now", "1+ release found on Apple Music or Spotify"),
    "A place to listen": ("The kit's first job is to get the music heard", "a Spotify or Apple Music artist link that resolves"),
    "Real bio (artist's words + audited copy)": ("The story must be the artist's, and every sentence must be true", "statement 40-400 words, 3 stated facts, bio passes G3"),
}


def build_plan(st: dict) -> dict:
    r = readiness(st)
    W = r["foundation_W"]
    blocking = [g for g in ("G1", "G2", "G3", "G4", "G5", "G6") if st["gates"][g] == "fail"]
    rejected = []
    e = st["engagement"]
    if e["score"] is None:
        rejected.append({"name": "Engagement Score", "reason": f"insufficient data ({len(e['platforms'])} platform(s) with data, 2 needed); not printed"})
    elif e["tier"] == "emerging":
        rejected.append({"name": "Engagement Score", "reason": "Emerging tier (0-24): not printed in Booking or Brand"})
    if not st["sound"].get("shown"):
        rejected.append({"name": "Sound Summary™", "reason": st["sound"].get("hidden_reason") or "hidden"})
    for o in st["open_items"]:
        if o["code"] in ("file_below_min", "conflict_release_date", "split_profiles", "link_rejected", "press_no_source", "highlight_no_date"):
            rejected.append({"name": o["code"], "reason": o["message"]})
    approved = [{"name": k, "share_pts": None} for k, ok in r["multipliers"].items() if ok]
    candidates = [{"name": k} for k, ok in r["multipliers"].items() if not ok]
    if blocking and not st.get("allow_draft"):
        decision = "stop"
    elif blocking or W < 1:
        decision = "draft" if st.get("allow_draft") else "stop"
    else:
        decision = "build"
    return {
        "artifact_type": "one-must-act-plan", "slug": st["slug"], "version": st["version"], "config_version": st["config_version"],
        "decision": decision, "status": st["status"], "blocking_gates": blocking,
        "hundred": {"statement": f"A kit for {st['intake']['artist_name']} that each requested audience can act on in under 60 seconds",
                    "number": "every requested view >= 90 (Label-Grade) with its audience requirement; G1-G7 pass; Jev verdict PASS",
                    "views": {v: x["audience_requirement"] for v, x in r["views"].items()},
                    "verification": "scripts/build.py (gates + scripts/score.py + scripts/jev_qa.py)",
                    "threshold_T": "every view >= 75 (Professional), G1-G7 pass, Jev PASS or caller-accepted WARN"},
        "one": {"job_to_be_done": "When a booker, editor or brand opens the kit, they hear the music, trust every fact and know how to reach the artist",
                "items": [{"item": i["item"], "why": WHY[i["item"]][0], "done_when": WHY[i["item"]][1], "owner": "artist + agent",
                           "status": "done" if i["ok"] else "missing", "evidence": i["evidence"]} for i in r["foundation"]],
                "fractions": [i["item"] for i in r["foundation"] if not i["ok"]], "W": W},
        "multipliers": {"approved": approved, "candidates": candidates, "rejected": rejected, "counted": r["multipliers_counted"],
                        "note": "Multipliers count only when W = 1 (you cannot multiply a fraction)."},
        "zero": {"gates": st["gates"], "facts": len(st["facts"]), "releases": st["catalog"]["counts"]["releases_total"],
                 "open_items_blocking": [o["message"] for o in st["open_items"] if o.get("blocking")],
                 "current_stage": "1 · foundation" if W < 1 else "2-99 · multipliers"},
        "readiness": {v: {"score": x["score"], "tier": x["tier"], "audience_requirement_met": x["audience_requirement_met"]} for v, x in r["views"].items()},
        "actions": r["all_actions"][:6],
        "fpe_check": {"finish": W == 1 and not blocking, "process": True, "effective": all(x["score"] >= 90 and x["audience_requirement_met"] for x in r["views"].values())},
    }


def to_yaml(obj, indent=0) -> str:
    sp = "  " * indent
    out = []
    if isinstance(obj, dict):
        for k, v in obj.items():
            if isinstance(v, (dict, list)) and v:
                out.append(f"{sp}{k}:")
                out.append(to_yaml(v, indent + 1))
            else:
                out.append(f"{sp}{k}: {_scalar(v)}")
    elif isinstance(obj, list):
        for v in obj:
            if isinstance(v, dict) and v:
                first = True
                for k, vv in v.items():
                    pre = f"{sp}- " if first else f"{sp}  "
                    first = False
                    if isinstance(vv, (dict, list)) and vv:
                        out.append(f"{pre}{k}:")
                        out.append(to_yaml(vv, indent + 2))
                    else:
                        out.append(f"{pre}{k}: {_scalar(vv)}")
            else:
                out.append(f"{sp}- {_scalar(v)}")
    return "\n".join(out)


def _scalar(v):
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return str(v)
    if isinstance(v, (list, dict)):
        return "[]" if isinstance(v, list) else "{}"
    return '"' + str(v).replace("\\", "\\\\").replace('"', '\\"') + '"'


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    p = build_plan(load(sys.argv[1]))
    y = "# One Must Act plan · Artispreneur EPK Agent\n" + to_yaml(p) + "\n"
    if "--out" in sys.argv:
        Path(sys.argv[sys.argv.index("--out") + 1]).write_text(y, encoding="utf-8")
    print(y)
    sys.exit(0 if p["decision"] == "build" else 3)
