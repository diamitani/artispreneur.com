#!/usr/bin/env python3
"""One Must Act readiness per audience view, from an epk.v1 state. Deterministic.

Usage:  python scripts/score.py state.json
Foundation (the 1) = 5 items x 10 pts. Multipliers (2-99) add up to 50 pts, weighted per view, and count only when
the foundation is whole (W = 1). Without the view's audience requirement the score is capped at 89.
Tiers: >= 90 Label-Grade · >= 75 Professional · >= 55 Adequate · >= 30 Needs Work · else Not Ready.
(The Engagement Score itself lives in stage4_social.py, formula engagement_v1.)
"""
from __future__ import annotations

import json
import sys

from epk_lib import load

WEIGHTS = {  # each row sums to 50
    "general": {"stats": 7, "press": 8, "live": 6, "rider": 3, "discography": 7, "engagement": 5, "credits": 5, "portrait": 4, "sound": 5},
    "booking": {"stats": 5, "press": 4, "live": 12, "rider": 10, "discography": 4, "engagement": 6, "credits": 2, "portrait": 3, "sound": 4},
    "media":   {"stats": 5, "press": 14, "live": 4, "rider": 1, "discography": 7, "engagement": 4, "credits": 6, "portrait": 4, "sound": 5},
    "brand":   {"stats": 7, "press": 6, "live": 3, "rider": 1, "discography": 5, "engagement": 14, "credits": 6, "portrait": 4, "sound": 4},
}
NEEDS = {"booking": "real shows (Q-PERF or highlights) and a complete technical rider", "media": "a real press quote",
         "brand": "an Engagement Score (2+ platforms with data)", "general": "a real press quote or real shows"}
ACTION = {
    "stats": "Add facts that feed the stats strip (releases, recordings, Engagement Score)",
    "press": "Add one real press quote: exact words (40 max), outlet and https link",
    "live": "Answer the performance questions (shows in the last 12 months, notable venues) or add dated highlights",
    "rider": "Complete the technical rider (headcount, set lengths, setup time)",
    "discography": "Connect the streaming profile that holds the full catalog (3+ releases)",
    "engagement": "Connect 2+ of YouTube, TikTok, Instagram, SoundCloud so the Engagement Score can be computed",
    "credits": "List credits on other artists' releases (Q-PROD / Q-WRITE) with links",
    "portrait": "Add a portrait press photo (1350x1800px or larger)",
    "sound": "Make sure 4+ thirty-second previews can be analyzed (Apple Music or Spotify catalog)",
}


def foundation(st: dict) -> list[dict]:
    it = st["intake"]
    g1 = st["gate_detail"]["G1"]
    ident_ok = not [m for m in g1["missing"] if m in ("artist_name", "artist_type", "genres", "city", "contact_email", "email_confirmed")]
    rel = st["catalog"]["releases"]
    return [
        {"item": "Identity + confirmed booking email", "ok": ident_ok, "evidence": f"{it.get('artist_name')} · {it.get('contact_email') or 'no email'} · confirmed={it.get('email_confirmed')}"},
        {"item": "Press photo", "ok": bool((st["files"] or {}).get("photo_landscape")), "evidence": "landscape photo supplied" if (st["files"] or {}).get("photo_landscape") else "none"},
        {"item": "Latest release", "ok": bool(rel), "evidence": (rel[0]["title"] + " · " + rel[0]["date"]) if rel else "none"},
        {"item": "A place to listen", "ok": any(l["platform"] in ("spotify", "apple") for l in st["links"]), "evidence": f"{sum(l['platform'] in ('spotify', 'apple') for l in st['links'])} streaming link(s)"},
        {"item": "Real bio (artist's words + audited copy)", "ok": st["gates"]["G3"] == "pass" and "artist_statement" not in g1["missing"] and "stated_facts" not in g1["missing"],
         "evidence": f"G3 {st['gates']['G3']}; statement/facts " + ("ok" if "artist_statement" not in g1["missing"] and "stated_facts" not in g1["missing"] else "missing")},
    ]


def multipliers(st: dict) -> dict:
    a = st["addons"]
    return {
        "stats": len(st.get("stats") or []) >= 2,
        "press": any(p.get("quote") for p in st["intake"].get("press") or []),
        "live": bool((a.get("live") or {}).get("shows_12mo") or st["intake"].get("highlights")),
        "rider": a.get("status", {}).get("rider") == "complete",
        "discography": st["catalog"]["counts"]["releases_total"] >= 3,
        "engagement": st["engagement"]["score"] is not None,
        "credits": bool(st["catalog"].get("credits")),
        "portrait": bool((st["files"] or {}).get("photo_portrait")),
        "sound": bool(st["sound"].get("shown")),
    }


def audience_met(view: str, m: dict) -> bool:
    return {"booking": m["live"] and m["rider"], "media": m["press"], "brand": m["engagement"], "general": m["press"] or m["live"]}[view]


def tier(s):
    return "Label-Grade" if s >= 90 else "Professional" if s >= 75 else "Adequate" if s >= 55 else "Needs Work" if s >= 30 else "Not Ready"


def readiness(st: dict) -> dict:
    f = foundation(st)
    done = sum(i["ok"] for i in f)
    W = done / len(f)
    m = multipliers(st)
    views = {}
    for v in [x for x in ("booking", "media", "brand", "general") if x in (st["intake"].get("views") or [])]:
        w = WEIGHTS[v]
        pts = sum(w[k] for k, ok in m.items() if ok)
        score = done * 10 + (pts if W == 1 else 0)
        met = audience_met(v, m)
        capped = score >= 90 and not met
        score = 89 if capped else score
        views[v] = {"score": score, "tier": tier(score), "audience_requirement": NEEDS[v], "audience_requirement_met": met, "capped_at_89": capped}
    actions = [{"action": f"Provide: {i['item']}", "npao": "Necessity", "serves": "1", "owner": "artist"} for i in f if not i["ok"]]
    for o in st["open_items"]:
        if o.get("blocking") and not any(o["message"][:30] in a["action"] for a in actions):
            actions.append({"action": o["message"], "npao": "Necessity", "serves": "1", "owner": "artist"})
    for v, r in views.items():
        if not r["audience_requirement_met"]:
            actions.append({"action": f"For the {v} view, add {NEEDS[v]}", "npao": "Priority", "serves": "100", "owner": "artist"})
    allw = {k: sum(WEIGHTS[v][k] for v in views) for k in m}
    for k in sorted([k for k, ok in m.items() if not ok], key=lambda k: (-allw[k], k)):
        actions.append({"action": ACTION[k], "npao": "Opportunity", "serves": "2-99", "owner": "artist"})
    order = {"Necessity": 0, "Anxiety": 1, "Priority": 2, "Opportunity": 3}
    seen, uniq = set(), []
    for a in sorted(actions, key=lambda a: order[a["npao"]]):
        if a["action"] not in seen:
            seen.add(a["action"]); uniq.append(a)
    return {"foundation": f, "foundation_W": round(W, 2), "multipliers": m, "multipliers_counted": W == 1, "views": views,
            "next_actions": uniq[:3], "all_actions": uniq}


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    print(json.dumps(readiness(load(sys.argv[1])), indent=2))
