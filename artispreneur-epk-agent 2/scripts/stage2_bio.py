"""Stage 2: bio. Code builds the slot plan (storyline, beats, slots S1–S6, fact ids); the Writer (any model, or the
rule-based fallback below) fills the slots; the audit (Gate G3) rejects any sentence without a source, any number
that is not a fact value, banned terms, wrong lengths. Spec §Stage 2."""
from __future__ import annotations

import datetime as dt
import re

from epk_lib import cfg, fmt_date, sentences, sha256_json, words
from facts import renderings

ROLE_WORD = {"solo_performer": "performer", "band": "band", "dj": "DJ", "producer": "producer", "songwriter": "songwriter",
             "session_musician": "session musician"}
PRON = {"he": ("he", "his", "him"), "she": ("she", "her", "her"), "they": ("they", "their", "them")}
EMOJI = re.compile("[\U0001F300-\U0001FAFF☀-➿]")
FULL_MONTH = re.compile(r"\b(January|February|March|April|June|July|August|September|October|November|December)\b")


def join(items):
    items = [i for i in items if i]
    return items[0] if len(items) == 1 else (", ".join(items[:-1]) + " and " + items[-1] if items else "")


def roles_text(types):
    return join([ROLE_WORD.get(t, t) for t in types]) or "artist"


def identity_facts(intake: dict, ledger, at: str):
    ledger.add("artist_name", intake["artist_name"], "artist", at)
    if intake.get("legal_name") and intake.get("show_legal_name", True):
        ledger.add("legal_name", intake["legal_name"], "artist", at)
    if intake.get("aliases"):
        ledger.add("aliases", intake["aliases"], "artist", at)
    ledger.add("city", intake.get("city"), "artist", at, confirmed=not intake.get("city_conflict"))
    ledger.add("artist_type", [ROLE_WORD.get(t, t) for t in intake.get("artist_type") or []], "artist", at)
    ledger.add("genres", intake.get("genres") or [], "artist", at)
    if intake.get("artist_statement"):
        ledger.add("artist_statement", intake["artist_statement"], "artist", at)
    for i, f in enumerate(intake.get("stated_facts") or [], 1):
        ledger.add(f"stated_fact_{i}", f, "artist", at)
    for i, h in enumerate(intake.get("highlights") or [], 1):
        ledger.add(f"highlight_{i}", {k: h.get(k) for k in ("what", "where", "date")}, "artist" if not h.get("source_url") else "press", at, h.get("source_url") or "")
    for i, p in enumerate(intake.get("press") or [], 1):
        if p.get("quote"):
            ledger.add(f"press_{i}", {"quote": p["quote"], "outlet": p.get("outlet"), "date": p.get("date")}, "press", at, p.get("url"))
    if intake.get("whats_next"):
        ledger.add("whats_next", intake["whats_next"], "artist", at)


def storyline(intake: dict, snap: dict, ref_date: str) -> dict:
    ref = dt.date.fromisoformat(ref_date[:10])
    recent = [h for h in intake.get("highlights") or [] if h.get("date") and 0 <= (ref - dt.date.fromisoformat(h["date"][:10])).days <= 365]
    auds = [v.get("audience") or 0 for v in (snap.get("social") or {}).values()]
    sp = snap.get("spotify") or {}
    auds += [sp.get("followers") or 0, sp.get("monthly_listeners") or 0]
    mx = max(auds or [0])
    if recent:
        return {"angle": "Proof", "lead": "The highlight", "max_audience": mx, "override": recent[0].get("what")}
    for rule in cfg()["bio"]["storyline"][1:]:
        if rule.get("else") or mx < rule["max_audience_lt"]:
            return {"angle": rule["angle"], "lead": rule["lead"], "max_audience": mx}


def build_plan(intake: dict, cat: dict, sound: dict, eng: dict, add: dict, ledger, snap: dict, ref_date: str) -> dict:
    B = cfg()["bio"]
    L = ledger
    rel_ids = [L.id(f"release_{i}") for i in range(1, len(cat["releases"]) + 1)]
    first_i = max(range(len(cat["releases"])), key=lambda i: (-(int((cat["releases"][i]["date"] or "9999").replace("-", "")[:8] or 0)))) if cat["releases"] else None
    first_id = rel_ids[first_i] if first_i is not None else None
    albums = [rel_ids[i] for i, r in enumerate(cat["releases"]) if r["format"] in ("album", "ep")]
    hi = [L.id(f"highlight_{i}") for i in range(1, 9) if L.id(f"highlight_{i}")]
    cr = [L.id(f"credit_{i}") for i in range(1, 6) if L.id(f"credit_{i}")]
    pr = [L.id(f"press_{i}") for i in range(1, 6) if L.id(f"press_{i}")]
    sf = [L.id(f"stated_fact_{i}") for i in range(1, 4) if L.id(f"stated_fact_{i}")]
    s1 = L.ids("artist_name", "legal_name", "aliases", "city", "artist_type", "genres")
    s2 = L.ids("sound_one_liner", "sound_previews_n") or L.ids("genre_lane", "genres")
    slots = {
        "short": {"S1": s1, "S2": s2, "S3": L.ids("releases_total", "first_release_date")},
        "standard": {"S1": s1, "S2": s2, "S3": [x for x in [first_id] + albums[:3] if x] + L.ids("singles", "latest_release_date"),
                     "S4": (cr[:1] or hi[:1]), "S5": rel_ids[:1], "S6": sf[:1] + L.ids("artist_statement")},
        "long": {"S1": s1 + L.ids("artist_statement"), "S2": s2 + L.ids("title_themes", "genre_lane"),
                 "S3": [x for x in rel_ids if x][:14] + L.ids("releases_total", "singles", "albums", "first_release_date"),
                 "S4": (hi + cr + pr)[:3], "S5": rel_ids[:1] + L.ids("whats_next"), "S6": sf + L.ids("artist_statement")},
    }
    alloc = {"short": {"S1": 20, "S2": 15, "S3": 15},
             "standard": {"S1": 25, "S2": 20, "S3": 35, "S4": 25, "S5": 20, "S6": 25},
             "long": {"S1": 45, "S2": 45, "S3": 75, "S4": 55, "S5": 35, "S6": 45}}
    plan = {"prompt_version": B["prompt_version"], "config_version": cfg()["config_version"], "storyline": storyline(intake, snap, ref_date),
            "pronouns": intake.get("pronouns") or None,
            "beats": {"Origin": L.ids("city", "first_release_date"), "Tension": L.ids("artist_statement") or L.ids("genres"),
                      "Proof": (hi + cr + pr)[:2] or L.ids("releases_total"), "Mission": sf[:1] or L.ids("artist_type")},
            "lengths": {}}
    for ln, slotmap in slots.items():
        plan["lengths"][ln] = {"target": B["targets"][ln], "range": [int(B["targets"][ln] * (1 - B["tolerance"])), int(B["targets"][ln] * (1 + B["tolerance"]))],
                               "slots": [{"id": s, "rule": B["slot_rules"][s], "words": alloc[ln][s], "fact_ids": [i for i in ids if i]}
                                         for s, ids in slotmap.items() if s in B["slots"][ln]]}
    plan["tagline"] = {"max_words": B["tagline_max"], "fact_ids": L.ids("city", "artist_type", "genres")}
    plan["one_line_pitch"] = {"max_words": B["one_line_pitch_max"], "fact_ids": L.ids("artist_name", "city", "artist_type") + rel_ids[:1]}
    used = sorted({i for ln in plan["lengths"].values() for s in ln["slots"] for i in s["fact_ids"]} | set(plan["tagline"]["fact_ids"]) | set(plan["one_line_pitch"]["fact_ids"]))
    plan["facts"] = [L.by_id(i) for i in used]
    plan["plan_hash"] = sha256_json({"facts": plan["facts"], "lengths": plan["lengths"], "pv": plan["prompt_version"]})
    return plan


# ---------------------------------------------------------------- rule-based fallback writer (deterministic)
def fallback(plan: dict, intake: dict, cat: dict, sound: dict, ledger) -> dict:
    name = intake["artist_name"]
    pr = PRON.get((intake.get("pronouns") or "").split("/")[0].lower())
    he = pr[0].capitalize() if pr else name
    his = pr[1].capitalize() if pr else f"{name}'s"
    roles = roles_text(intake.get("artist_type") or [])
    city = (intake.get("city") or "").split(",")[0].strip()
    genres = join([g.lower() if g not in ("R&B", "EDM") else g for g in intake.get("genres") or []])
    L = ledger
    rels = cat["releases"]
    rid = lambda r: L.id(f"release_{rels.index(r) + 1}")  # noqa: E731
    legal = intake.get("legal_name") if intake.get("show_legal_name", True) and intake.get("legal_name") and intake.get("legal_name") != name else None

    def S1():
        t = (f"{legal} is a {city} {roles} who releases music as {name}." if legal else f"{name} is a {city} {roles}.")
        if genres:
            t += f" {his} work moves between {genres}."
        return [{"slot": "S1", "text": t, "fact_ids": L.ids("artist_name", "legal_name", "city", "artist_type", "genres")}]

    def S2(long=False):
        if sound.get("shown"):
            n = len(sound["previews"])
            line = sound["one_liner"][0].lower() + sound["one_liner"][1:]
            out = [{"slot": "S2", "text": f"Across {n} analyzed previews, the music measures as {line}", "fact_ids": L.ids("sound_one_liner", "sound_previews_n")}]
            if long and sound.get("themes"):
                out.append({"slot": "S2", "text": f"Recurring words in the song titles include {join(sound['themes'][:4])}.", "fact_ids": L.ids("title_themes")})
            return out
        return [{"slot": "S2", "text": f"{his} sound sits in {genres}.", "fact_ids": L.ids("genres")}] if genres else []

    def S3(mode):
        c = cat["counts"]
        if not rels:
            return []
        if mode == "short":
            return [{"slot": "S3", "text": f"{he} has released {c['releases_total']} records since {c['first_release_date'][:4]}.", "fact_ids": L.ids("releases_total", "first_release_date")}]
        first = min(rels, key=lambda r: (r["date"], r["title"]))
        follow = sorted([r for r in rels if r["format"] in ("album", "ep") and r is not first], key=lambda r: r["date"])[:2]
        t = f"{his} catalog began on {fmt_date(first['date'])} with the {first['format']} {first['title']}"
        ids = [rid(first)]
        if follow:
            t += ", followed by " + join([f"{r['title']} in {r['date'][:4]}" for r in follow])
            ids += [rid(r) for r in follow]
        if c["singles"]:
            t += f", plus {c['singles']} singles through {c['latest_release_date'][:4]}"
            ids += L.ids("singles", "latest_release_date")
        out = [{"slot": "S3", "text": t + ".", "fact_ids": ids}]
        if mode == "long":
            years = {}
            for r in rels:
                years.setdefault(r["date"][:4], []).append(r)
            for y in sorted(years)[:6]:
                rs = sorted(years[y], key=lambda r: (r["date"], r["title"]))
                kinds = {}
                for r in rs:
                    kinds[r["format"]] = kinds.get(r["format"], 0) + 1
                desc = join([f"{n} {k}{'s' if n != 1 else ''}" for k, n in sorted(kinds.items())])
                out.append({"slot": "S3", "text": f"In {y}, {pr[0] if pr else name} released {desc}, including {rs[-1]['title']}.", "fact_ids": [rid(r) for r in rs]})
        return out

    def S4(ln, n):
        out = []
        slot = next((s for s in plan["lengths"][ln]["slots"] if s["id"] == "S4"), {"fact_ids": []})
        for fid in slot["fact_ids"][:n]:
            f = L.by_id(fid)
            v = f["value"]
            if f["key"].startswith("credit_"):
                verb = {"producer": "produced", "production": "produced", "writer": "co-wrote", "feature": "featured on"}.get(str(v.get("role") or "").lower().split()[0] if v.get("role") else "", "is credited on")
                out.append({"slot": "S4", "text": f"{he} {verb} \"{v['title']}\"" + (f" for {v['artist']}" if v.get("artist") else "") + (f" ({fmt_date(v['date'])})" if v.get("date") else "") + ".", "fact_ids": [fid]})
            elif f["key"].startswith("highlight_"):
                out.append({"slot": "S4", "text": f"Highlights include {v['what']}" + (f" at {v['where']}" if v.get("where") else "") + f" on {fmt_date(v['date'])}.", "fact_ids": [fid]})
            elif f["key"].startswith("press_"):
                out.append({"slot": "S4", "text": f"{v['outlet']} has covered the music.", "fact_ids": [fid]})
        return out

    def S5(long=False):
        if not rels:
            return []
        r = rels[0]
        out = [{"slot": "S5", "text": f"{his} latest release is \"{r['title']}\", a {r['format']} released on {fmt_date(r['date'])}.", "fact_ids": [rid(r)]}]
        if long and L.get("whats_next"):
            out.append({"slot": "S5", "text": f"Next: {L.get('whats_next')}", "fact_ids": L.ids("whats_next")})
        return out

    def S6(n):
        return [{"slot": "S6", "text": f"In {('his' if pr and pr[0] == 'he' else 'her' if pr and pr[0] == 'she' else 'their') if pr else name + chr(39) + 's'} own words: “{L.get(f'stated_fact_{i}')}”", "fact_ids": L.ids(f"stated_fact_{i}")}
                for i in range(1, n + 1) if L.get(f"stated_fact_{i}")]

    bio = {"short": S1() + S2() + S3("short"),
           "standard": S1() + S2() + S3("standard") + S4("standard", 1) + S5() + S6(1),
           "long": S1() + S2(True) + S3("long") + S4("long", 3) + S5(True) + S6(3)}
    tl = f"{city} {roles} making {genres} records." if genres else f"{city} {roles}."
    pitch = f"{name} is a {city} {roles}" + (f"; latest release \"{rels[0]['title']}\" ({fmt_date(rels[0]['date'])})." if rels else ".")
    return {"plan_hash": plan["plan_hash"], "model": "rule-based", "prompt_version": plan["prompt_version"], "bio": bio,
            "tagline": {"text": tl[0].upper() + tl[1:], "fact_ids": plan["tagline"]["fact_ids"]},
            "one_line_pitch": {"text": pitch, "fact_ids": plan["one_line_pitch"]["fact_ids"] }}


# ---------------------------------------------------------------- audit (Gate G3)
def audit(copy: dict, plan: dict, ledger) -> dict:
    B = cfg()["bio"]
    fails = []
    valid = {f["id"]: f for f in ledger.facts}
    if copy.get("plan_hash") != plan["plan_hash"]:
        fails.append("writer output is for a different plan_hash (stale); regenerate")

    def check_entry(where, e):
        ids = e.get("fact_ids") or []
        if not ids:
            fails.append(f"{where}: sentence cites no fact: \"{e.get('text', '')[:60]}\"")
            return
        bad = [i for i in ids if i not in valid]
        if bad:
            fails.append(f"{where}: unknown fact ids {bad}")
            return
        unconf = [i for i in ids if not valid[i].get("confirmed", True)]
        if unconf:
            fails.append(f"{where}: cites unconfirmed facts {unconf} (leave them out)")
        allowed = set()
        for i in ids:
            allowed |= renderings(valid[i])
        blob = " ".join(allowed)
        text = e.get("text") or ""
        for n in re.findall(r"\d[\d,]*(?:\.\d+)?", text):
            if n.replace(",", "") not in blob.replace(",", "") and n not in blob:
                fails.append(f"{where}: number {n} is not a cited fact value")
        for q in re.findall(r"[\"“]([^\"”]+)[\"”]", text):
            if q.strip().lower().rstrip(".,") not in blob:
                fails.append(f"{where}: quoted text \"{q[:40]}\" is not a cited fact")
        low = text.lower()
        for b in B["banned"]:
            if re.search(r"\b" + re.escape(b) + r"\b", low):
                fails.append(f"{where}: banned term '{b}'")
        if "!" in text:
            fails.append(f"{where}: exclamation mark")
        if EMOJI.search(text):
            fails.append(f"{where}: emoji")
        if re.search(r"\b\d{4}-\d{2}-\d{2}\b", text) or FULL_MONTH.search(text):
            fails.append(f"{where}: date format must be like 'Mar 30, 2024'")

    for ln, entries in (copy.get("bio") or {}).items():
        for k, e in enumerate(entries):
            check_entry(f"bio.{ln}[{k}]", e)
        wc = sum(words(e.get("text", "")) for e in entries)
        lo, hi = plan["lengths"][ln]["range"]
        if not (lo <= wc <= hi):
            fails.append(f"bio.{ln}: {wc} words (needs {lo}-{hi})")
    for key, mx in (("tagline", B["tagline_max"]), ("one_line_pitch", B["one_line_pitch_max"])):
        e = copy.get(key) or {}
        check_entry(key, e)
        if words(e.get("text", "")) > mx:
            fails.append(f"{key}: {words(e.get('text', ''))} words (max {mx})")
    return {"status": "pass" if not fails else "fail", "failures": sorted(set(fails))}


def joined(copy: dict) -> dict:
    return {ln: " ".join(e["text"] for e in entries) for ln, entries in (copy.get("bio") or {}).items()}
