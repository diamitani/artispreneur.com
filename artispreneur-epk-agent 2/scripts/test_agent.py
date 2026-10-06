#!/usr/bin/env python3
"""Self-test for the Artispreneur EPK Agent engine (spec v1.0). Standard library + the scripts.

Usage:  python scripts/test_agent.py
Covers determinism, every stage formula, every gate, the Writer audit, privacy, themes and the two fixtures.
"""
from __future__ import annotations

import copy
import hashlib
import json
import re
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
ROOT = HERE.parent
PAT = json.loads((ROOT / "examples" / "pat-dia" / "submission.json").read_text())
NOVA = json.loads((ROOT / "examples" / "nova-reyes-fixture" / "submission.json").read_text())
PAT_BASE = ROOT / "examples" / "pat-dia"
NOVA_BASE = ROOT / "examples" / "nova-reyes-fixture"

import discography_csv  # noqa: E402
from facts import Ledger  # noqa: E402
from flow import run  # noqa: E402
from jev_qa import adjudicate  # noqa: E402
from render import render_html  # noqa: E402
from stage1_intake import check_link  # noqa: E402
from stage2_bio import audit  # noqa: E402
from stage3_catalog import build_catalog, classify, sound_summary  # noqa: E402
from stage4_social import platform_score  # noqa: E402

results = []


def test(name):
    def deco(fn):
        try:
            fn(); results.append((name, True, ""))
        except AssertionError as e:
            results.append((name, False, str(e)))
        except Exception as e:  # noqa: BLE001
            results.append((name, False, f"{type(e).__name__}: {e}"))
        return fn
    return deco


def st_of(sub, base):
    return run(copy.deepcopy(sub), base)


@test("determinism: same submission -> identical state and identical HTML (both fixtures)")
def _():
    for sub, base in ((PAT, PAT_BASE), (NOVA, NOVA_BASE)):
        a, b = st_of(sub, base), st_of(sub, base)
        assert json.dumps(a, sort_keys=True) == json.dumps(b, sort_keys=True), "state differs"
        ha, hb = (hashlib.sha256(render_html(x, base).encode()).hexdigest() for x in (a, b))
        assert ha == hb, "HTML differs"


@test("spec Pat Dia check: Sound Summary one-liner and bands reproduce exactly")
def _():
    s = st_of(PAT, PAT_BASE)["sound"]
    assert s["one_liner"] == "Warm, minor-key Alternative/Downtempo at a slow 78 BPM, mostly compact tracks.", s["one_liner"]
    b = s["bands"]
    assert (b["minor_confident"], b["minor_share_pct"], b["median_felt_bpm"], b["median_brightness_hz"], b["median_length"]) == ("7 of 8", 88, 78, 1897, "1:54"), b


@test("spec Pat Dia check: gates G1 + G6 stop the run, engagement = Insufficient data")
def _():
    st = st_of(PAT, PAT_BASE)
    assert st["status"] == "needs_input" and st["gates"]["G1"] == "fail" and st["gates"]["G6"] == "fail", st["gates"]
    assert st["engagement"]["score"] is None and st["engagement"]["tier"] == "insufficient_data"
    assert {"email_confirmed", "artist_statement", "stated_facts"} <= set(st["gate_detail"]["G1"]["missing"])


@test("Nova fixture: G1-G6 pass, Engaged 68, fixed tier sentence, Proof storyline")
def _():
    st = st_of(NOVA, NOVA_BASE)
    assert all(st["gates"][g] == "pass" for g in ("G1", "G2", "G3", "G4", "G5", "G6")), st["gates"]
    e = st["engagement"]
    assert e["score"] == 68 and e["tier_label"] == "Engaged", e
    assert e["sentence"].startswith("Nova Reyes's audience interacts consistently:"), e["sentence"]
    assert st["copy"]["storyline"]["angle"] == "Proof"


@test("Stage 3: classification (>=7 album, 3-6 EP, 1-2 single) and 2-second duplicate merge")
def _():
    assert classify(8, None) == "album" and classify(4, None) == "ep" and classify(2, None) == "single" and classify(3, "album") == "album"
    rows = [{"source": "apple", "profile": "X", "release": "A", "format": "Album", "date": "2020-01-01", "track": f"T{i}", "sec": 100 + i} for i in range(7)]
    rows += [{"source": "apple", "profile": "X", "release": "T1 (feat. Y)", "format": "Single", "date": "2021-01-01", "track": "T1 [feat. Y]", "sec": 102}]
    c = build_catalog({"catalog_rows": rows}, ["X"], Ledger(), "2026-01-01")
    assert c["counts"]["releases_total"] == 2 and c["counts"]["recordings_total"] == 7, c["counts"]


@test("Stage 3: tempo > 130 halved, key conf < 0.60 left out, < 4 previews hides the block")
def _():
    cat = {"recordings": [{"sec": 200, "genre": "House", "title": "a"}], "releases": [{}]}
    pv = [{"title": "a", "key": "A minor", "key_conf": 0.9, "bpm_detected": 250, "brightness_hz": 1000},
          {"title": "b", "key": "C major", "key_conf": 0.5, "bpm_detected": 120, "brightness_hz": 1000},
          {"title": "c", "key": "D minor", "key_conf": 0.9, "bpm_detected": 124, "brightness_hz": 1000},
          {"title": "d", "key": "E minor", "key_conf": 0.9, "bpm_detected": 126, "brightness_hz": 1000}]
    s = sound_summary({"previews": pv}, cat, Ledger(), "x")
    assert s["previews"][0]["bpm_felt"] == 125.0 and s["bands"]["minor_confident"] == "3 of 3" and s["bands"]["mood"] == "minor-key", s["bands"]
    assert not sound_summary({"previews": pv[:3]}, cat, Ledger(), "x")["shown"]


@test("Stage 4: engagement v1 parts and caps (E, C, K, G) match a hand calculation")
def _():
    import datetime as dt
    posts = [{"date": f"2026-09-{d:02d}", "likes": 90, "comments": 10, "views": 2000} for d in (28, 25, 22, 19, 16, 13)]
    r = platform_score("youtube", {"audience": 1000, "audience_30d_ago": 950, "posts": posts}, dt.date(2026, 10, 1))
    # E: 100/2000 = 5% -> 83.3 ; C: 10/1000 = 1% -> capped 100 ; K: 6 posts -> 50 ; G: 50 + 10*5.263 = 102.6 -> 100
    assert (r["E"], r["C"], r["K"], r["G"]) == (83.3, 100.0, 50.0, 100.0), r
    assert abs(r["S"] - (0.5 * 83.333 + 20 + 10 + 10)) < 0.1, r["S"]
    assert platform_score("youtube", {"audience": 1000, "posts": posts[:2]}, dt.date(2026, 10, 1)) is None  # < 3 posts = no data


@test("Stage 1: links must be https, accepted host, artist page, not private")
def _():
    assert check_link("spotify", "http://open.spotify.com/artist/x", {})[1] == "not https"
    assert check_link("spotify", "https://open.spotify.com/track/x", {})[0] is False
    assert check_link("apple", "https://evil.example/artist/x", {})[0] is False
    assert check_link("other", "https://10.0.0.5/x", {})[1] == "private host"
    assert check_link("spotify", "https://open.spotify.com/artist/x?si=1", {"https://open.spotify.com/artist/x?si=1": 404})[0] is False
    assert check_link("instagram", "https://www.instagram.com/someone/", {})[0] is True


@test("Stage 2 / G3: the fixture Writer reply passes; invented number, banned word, no fact, fake quote, bad date, stale hash all fail")
def _():
    st = st_of(NOVA, NOVA_BASE)
    L = Ledger(); L.facts = st["facts"]; L._by_key = {f["key"]: f["id"] for f in st["facts"]}
    good = NOVA["writer_output"]
    assert audit(good, st["plan"], L)["status"] == "pass"
    cases = {
        "number": ("She has 2 million streams.", ["f_001"]), "banned": ("She is a legendary DJ.", ["f_001"]),
        "nofact": ("She plays records.", []), "quote": ("She said “I am the greatest”.", ["f_001"]),
        "date": ("Her single came out August 22, 2026.", ["f_013"]),
    }
    for k, (txt, ids) in cases.items():
        bad = copy.deepcopy(good)
        bad["bio"]["short"][0] = {"slot": "S1", "text": txt, "fact_ids": ids}
        assert audit(bad, st["plan"], L)["status"] == "fail", k
    stale = dict(good, plan_hash="0" * 64)
    assert audit(stale, st["plan"], L)["status"] == "fail"


@test("Stage 5 / G6: fees private by default; skipped modules pass G6; split note never public")
def _():
    st = st_of(NOVA, NOVA_BASE)
    assert "Fee range available on request." in st["addons"]["fee_lines"]
    html = render_html(st, NOVA_BASE)
    assert "$3,500" not in html and "50/50 writer split" not in html
    s2 = copy.deepcopy(NOVA); s2["intake"]["addons"]["fees"]["show_fees"] = True
    assert any("Local shows: $1,500–$3,000" in l for l in st_of(s2, NOVA_BASE)["addons"]["fee_lines"])
    s3 = copy.deepcopy(PAT); s3["intake"]["addons"] = {"skipped": ["rates", "Q-WRITE"]}
    assert st_of(s3, PAT_BASE)["gates"]["G6"] == "pass"


@test("themes change the look, never the structure; official theme uses only its 7 hex tokens")
def _():
    st = st_of(NOVA, NOVA_BASE)
    strip = lambda h: re.findall(r'<(\w+)[^>]*?(?:id|class)="([^"]+)"', re.sub(r"<style>.*?</style>", "", h, flags=re.S))  # noqa: E731
    a = render_html(st, NOVA_BASE)
    st2 = copy.deepcopy(st); st2["theme"] = "noir"
    b = render_html(st2, NOVA_BASE)
    norm = lambda xs: [(t, c.replace("theme-noir", "theme-artispreneur")) for t, c in xs]  # noqa: E731
    assert norm(strip(a)) == norm(strip(b)) and a != b
    hexes = {x.lower() for x in re.findall(r"#[0-9a-fA-F]{6}\b", re.sub(r'(src|href)="[^"]*"', "", a))}
    assert hexes <= {"#c0272d", "#f5c100", "#ffffff", "#1a1a1a", "#4a4a4a", "#f9f6ef", "#fff8d6"}, hexes
    assert "Built with Artispreneur · Art Means Business." in a


@test("no {{placeholders}} and no scripts in rendered kits")
def _():
    for sub, base in ((PAT, PAT_BASE), (NOVA, NOVA_BASE)):
        h = render_html(st_of(sub, base), base)
        assert not re.search(r"\{\{[^}]+\}\}", h) and "<script" not in h.lower()


@test("discography CSV is formula-injection safe")
def _():
    st = st_of(NOVA, NOVA_BASE)
    st["catalog"]["releases"][0]["title"] = "=HYPERLINK(\"x\")"
    with tempfile.TemporaryDirectory() as t:
        p = Path(t) / "d.csv"; discography_csv.write(st, p)
        assert "'=HYPERLINK" in p.read_text()


@test("Jev QA: placeholder email / private data -> BLOCK; filler -> WARN; nothing -> PASS")
def _():
    f = lambda c: {"gate": "G1", "check": c, "message": c, "owner": "artist", "evidence": ""}  # noqa: E731
    assert adjudicate({"findings": [f("placeholder_email")]})["verdict"] == "BLOCK"
    assert adjudicate({"findings": [f("private_data")]})["verdict"] == "BLOCK"
    assert adjudicate({"findings": [f("filler_word")]})["verdict"] == "WARN"
    assert adjudicate({"findings": []})["verdict"] == "PASS"


if __name__ == "__main__":
    for n, p, m in results:
        print(("PASS  " if p else "FAIL  ") + n + ("" if p else f"  -> {m}"))
    print(f"\n{sum(r[1] for r in results)}/{len(results)} passed")
    sys.exit(0 if all(r[1] for r in results) else 1)
