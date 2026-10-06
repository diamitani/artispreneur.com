#!/usr/bin/env python3
"""The fixed EPK flow (spec v1.0): submission (intake + platform snapshot) -> epk.v1 state.

Usage:  python scripts/flow.py submission.json [--out state.json]

Computing order (spec "End-to-end flow"): every fact is computed by code first; the bio is written last.
  Stage 1 intake ............ G1  (needs_input)
  platform facts ledger ..... G2  (needs_review)
  Stage 3 catalog + sound ... G4  (hide Sound block if < 4 previews)
  Stage 4 social + score .... G5  ("Insufficient data")
  Stage 5 add-ons ........... G6  (needs_input)
  Stage 2 bio plan -> Writer -> audit ... G3 (needs_review after 3 tries)
  (render + G7 happen in build.py)
Same submission + same snapshot -> identical state. No network, no clock, no randomness.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from epk_lib import ROOT, cfg, dump, load, sha256_json, slugify
from facts import Ledger, g2
from stage1_intake import item, stage1
from stage2_bio import audit, build_plan, fallback, identity_facts, joined
from stage3_catalog import build_catalog, g4, sound_summary
from stage4_social import engagement, g5, tiles
from stage5_addons import stage5

CACHE = ROOT / "cache" / "writer"


def find_writer_output(sub: dict, plan_hash: str) -> dict | None:
    w = sub.get("writer_output")
    if w and w.get("plan_hash") == plan_hash:
        return w
    p = CACHE / f"{plan_hash}.json"
    if p.exists():
        return json.loads(p.read_text(encoding="utf-8"))
    return None


def run(sub: dict, base: Path | None = None) -> dict:
    C = cfg()
    snap = sub.get("snapshot") or {}
    at_sub = sub.get("submitted_at") or snap.get("fetched_at") or "1970-01-01T00:00:00Z"
    at_snap = snap.get("fetched_at") or at_sub
    sid = sub.get("submission_id") or sha256_json(sub.get("intake") or {})[:32]
    slug = sub.get("slug") or f"{slugify((sub.get('intake') or {}).get('artist_name'))}_{sid.replace('-', '')[:8]}"

    s1 = stage1(sub, base)
    intake = s1["intake"]
    open_items = list(s1["open_items"])
    L = Ledger()
    identity_facts(intake, L, at_sub)
    if intake.get("contact_email"):
        L.add("contact_email", intake["contact_email"], "artist", at_sub, confirmed=intake["email_confirmed"])

    cat = build_catalog(snap, [intake["artist_name"]] + intake.get("aliases", []), L, at_snap)
    from epk_lib import norm_title
    for cv in s1["files"].get("cover_art") or []:  # artist-supplied cover art wins over platform art
        key = norm_title(cv.get("release") or Path(cv["src"]).stem)
        for r in cat["releases"]:
            if norm_title(r["title"]) == key or (key and key in norm_title(r["title"]) and len(key) > 5):
                r["cover"] = {"src": cv["src"], "alt": cv.get("alt") or f"{r['title']} cover art"}
    for c in cat["conflicts"] + list(snap.get("conflicts") or []):
        open_items.append(c if "code" in c else item("conflict", c.get("message", str(c))))
    gate2 = g2(L, cat["conflicts"])
    sound = sound_summary(snap, cat, L, at_snap)
    gate4 = g4(cat, sound)
    if gate4.get("reason"):
        open_items.append(item("sound_hidden" if gate4["status"] == "pass_sound_hidden" else "no_release", gate4["reason"], gate4["status"] == "fail"))

    eng = engagement(snap, intake["artist_name"], L, at_snap)
    gate5 = g5(eng, snap, intake["artist_name"], at_snap)
    if eng["score"] is None:
        open_items.append(item("engagement_insufficient", f"Engagement Score: insufficient data. {eng.get('note', '')}".strip(), False))
    link_tiles = tiles(s1["links"], snap, bool(intake.get("show_small_counts")))

    add = stage5(intake, cat["credits"], L, at_sub)
    gate6 = add["gate"]
    for mod, st in add["status"].items():
        if st == "missing":
            prefix = mod if mod.startswith("Q-") else mod
            miss = [x for x in add["missing"] if x.startswith(prefix)]
            open_items.append(item(f"addon_{mod}", f"{mod}: complete it or mark it skipped (missing {', '.join(miss)}).", True))

    plan = build_plan(intake, cat, sound, eng, add, L, snap, at_snap)
    w = find_writer_output(sub, plan["plan_hash"])
    copy = w if w else fallback(plan, intake, cat, sound, L)
    gate3 = audit(copy, plan, L)
    gate3["writer"] = copy.get("model") if w else "rule-based fallback (no Writer output for this plan_hash; run scripts/writer.py)"
    if gate3["status"] == "fail":
        open_items.append(item("bio_audit", "Bio audit (G3) failed: " + "; ".join(gate3["failures"][:4]) + (" …" if len(gate3["failures"]) > 4 else ""), True))

    # stats strip (stages 3-4): up to 4 sourced tiles
    stats = []
    if eng["score"] is not None:
        stats.append({"value": str(eng["score"]), "label": "Engagement Score", "fact_id": L.id("engagement_score")})
    cnt = cat["counts"]
    if cnt["releases_total"]:
        stats.append({"value": str(cnt["releases_total"]), "label": "Releases", "fact_id": L.id("releases_total")})
    if cnt["recordings_total"]:
        stats.append({"value": str(cnt["recordings_total"]), "label": "Recordings", "fact_id": L.id("recordings_total")})
    if cnt["first_release_date"]:
        stats.append({"value": cnt["first_release_date"][:4], "label": "Releasing since", "fact_id": L.id("first_release_date")})
    if sound["shown"] and len(stats) < 4:
        stats.append({"value": str(sound["bands"]["median_felt_bpm"]), "label": "Median BPM (felt)", "fact_id": L.id("sound_median_bpm")})
    stats = stats[:4]

    gates = {"G1": s1["gate"]["status"], "G2": gate2["status"], "G3": gate3["status"], "G4": gate4["status"],
             "G5": gate5["status"], "G6": gate6["status"], "G7": "pending"}
    if gates["G1"] == "fail" or gates["G6"] == "fail" or gates["G4"] == "fail":
        status = "needs_input"
    elif gates["G2"] == "fail" or gates["G3"] == "fail" or gates["G5"] == "fail":
        status = "needs_review"
    else:
        status = "building"
    uniq = {json.dumps(o, sort_keys=True): o for o in open_items}.values()
    open_items = sorted(uniq, key=lambda o: (0 if o.get("blocking") else 1, o["code"], o["message"]))

    return {
        "schema_version": "epk.v1", "config_version": C["config_version"], "slug": slug, "submission_id": sid,
        "version": sub.get("version", 1), "status": status, "allow_draft": bool(sub.get("allow_draft")),
        "theme": sub.get("theme") or C["render"]["default_theme"], "year": str(sub.get("year") or at_snap[:4]), "lang": sub.get("lang", "en"),
        "submitted_at": at_sub, "snapshot_fetched_at": at_snap,
        "intake": {k: v for k, v in intake.items() if k != "addons"}, "addons_input": intake.get("addons") or {},
        "links": link_tiles, "files": s1["files"], "facts": L.facts,
        "catalog": {"releases": cat["releases"], "counts": cat["counts"], "credits": add["credits"],
                    "popular": [(t if isinstance(t, str) else t.get("title")) for t in ((snap.get("spotify") or {}).get("top_tracks") or [])][: C["catalog"]["display"]["popular_rows"]]},
        "sound": sound, "engagement": eng, "addons": {k: v for k, v in add.items() if k not in ("gate", "split_note_private")},
        "private": {"split_note": add.get("split_note_private"), "fees": (intake.get("addons") or {}).get("fees"), "rates": (intake.get("addons") or {}).get("rates")},
        "copy": {"prompt_version": plan["prompt_version"], "model": copy.get("model"), "plan_hash": plan["plan_hash"],
                 "storyline": plan["storyline"], "beats": plan["beats"],
                 "bio": {**joined(copy), "one_line_pitch": (copy.get("one_line_pitch") or {}).get("text", ""), "tagline": (copy.get("tagline") or {}).get("text", "")},
                 "slots": copy.get("bio"), "tagline_ids": (copy.get("tagline") or {}).get("fact_ids"), "pitch_ids": (copy.get("one_line_pitch") or {}).get("fact_ids"),
                 "cards": copy.get("cards") or {}},
        "plan": plan, "stats": stats, "open_items": open_items, "gates": gates,
        "gate_detail": {"G1": s1["gate"], "G2": gate2, "G3": gate3, "G4": gate4, "G5": gate5, "G6": gate6},
        "artifacts": {},
    }


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = Path(sys.argv[1]).resolve()
    st = run(load(src), src.parent)
    out = Path(sys.argv[sys.argv.index("--out") + 1]) if "--out" in sys.argv else src.with_name(st["slug"] + "_state.json")
    dump(st, out)
    print(json.dumps({"slug": st["slug"], "status": st["status"], "gates": st["gates"], "open_items": [o["message"] for o in st["open_items"]]}, indent=2))
