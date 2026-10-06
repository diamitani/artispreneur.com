"""Deterministic pipeline steps for the n8n EPK workflows. No network, no LLM; pure functions on the state JSON.

merge_facts   raw platform job results -> state.facts, platform links, previews, open items
engagement    state.facts.platforms -> state.engagement (honest: insufficient_data when < 2 platforms)
apply_analysis  analyst prose + audio rows -> state.analysis
assemble      writer prose + computed stats -> state.copy / storyline / featured / credits
audit         claims audit (Jev-style): every number, banned phrase, placeholder, length
patch         validated JSON-patch from the edit planner; whitelist; returns earliest phase to rerun
"""
import copy, datetime, re, statistics
from render import derive

PHASES = ["extract", "analyze", "write", "render"]
VIEW_KEYS = {"booking": "booking", "media": "media", "partnership/brand": "brand", "brand": "brand", "general": "general"}
BANNED = ["passionate", "unique journey", "legendary", "groundbreaking", "revolutionary", "guaranteed", "award-winning", "best-selling",
          "rising star", "going viral", "taking the world by storm", "one of a kind", "next big thing", "literally"]
PLACEHOLDER = re.compile(r"(__[A-Z_]+__|lorem ipsum|\bTODO\b|\bTBD\b|\bxxx\b|your_|\[insert)", re.I)
EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

def human_date(iso):
    y, m, d = iso[:10].split("-")
    return f"{MONTHS[int(m)-1]} {int(d)}, {y}"

def mmss(sec):
    return f"{int(sec)//60}:{int(sec)%60:02d}"

def norm_title(t):
    s = re.sub(r"\(.*?\)|\[.*?\]", "", t.lower())
    return re.sub(r"[^a-z0-9]", "", s).replace("gdi", "")

# ---------------------------------------------------------------- merge_facts
def merge_facts(state, jobs, max_previews=12):
    st = copy.deepcopy(state)
    st.setdefault("input", {})
    facts = {"catalog": [], "platforms": {"apple": [], "spotify": [], "youtube": [], "other": []}}
    links, previews, credits, open_items = [], [], [], []
    for j in jobs:
        p, url = j.get("platform"), j.get("url")
        if j.get("skipped"):
            open_items.append(f"**{p or 'link'} skipped:** {j['skipped']} ({url}). Paste the numbers or connect the account.")
            continue
        if not j.get("ok"):
            open_items.append(f"**{p} fetch failed** for {url}: {j.get('error', 'unknown error')}. Paste the numbers or reconnect.")
            continue
        d = j["data"]
        if p == "apple":
            facts["platforms"]["apple"].append({"profile": d["profile"], "url": url, "genre_tags": d.get("genre_tags", [])})
            for r in d["rows"]:
                row = {"profile": d["profile"], "release": r["release"], "format": r["format"], "date": r["date"][:10],
                       "track": r["track"], "sec": round(r["sec"]), "genre": r.get("genre", "")}
                facts["catalog"].append(row)
                if r.get("preview"):
                    previews.append({"track": r["track"], "url": r["preview"], "release": r["release"], "profile": d["profile"], "date": row["date"]})
            links.append({"label": "Apple Music", "handle": d["profile"], "url": url})
        elif p == "spotify":
            facts["platforms"]["spotify"].append({"profile": d["profile"], "url": url, "followers": d.get("followers"), "popularity": d.get("popularity"), "releases": d.get("releases", [])})
            links.append({"label": "Spotify", "handle": d["profile"], "url": url})
        elif p == "youtube":
            facts["platforms"]["youtube"].append({"title": d["title"], "url": url, "subs": d.get("subs"), "videos": d.get("videos"), "views": d.get("views"),
                                                  "likes": d.get("likes"), "comments": d.get("comments"), "last_upload": d.get("last_upload"), "items": d.get("items", [])})
            credits += d.get("credits", [])
            links.append({"label": "YouTube", "handle": d["title"], "url": url})
        else:
            facts["platforms"]["other"].append({"platform": p, "url": url, "followers": d.get("followers"), "snippet": (d.get("snippet") or "")[:1500]})
            links.append({"label": (p or "Link").title(), "handle": url.split("//")[-1].split("/")[0], "url": url})
    # dupes: same normalized title and duration across album track and single
    seen = {}
    for r in sorted(facts["catalog"], key=lambda r: (r["format"] != "Album", r["date"])):
        k = (r["profile"], norm_title(r["track"]), r["sec"])
        if k in seen:
            r["dupe"] = True
        else:
            seen[k] = True
    # previews: one per release, spread evenly across time, newest release gets the waveform
    per_release = {}
    for pv in sorted(previews, key=lambda x: x["date"]):
        per_release.setdefault((pv["profile"], pv["release"]), pv)
    rel = sorted(per_release.values(), key=lambda x: x["date"])
    n = len(rel)
    if n > max_previews:
        idx = sorted({round(i * (n - 1) / (max_previews - 1)) for i in range(max_previews)})
        rel = [rel[i] for i in idx]
    sel = [{"track": x["track"], "url": x["url"]} for x in rel]
    if sel:
        sel[-1]["wave"] = True
    # open items (deterministic)
    inp = st["input"]
    if not inp.get("email_confirmed"):
        open_items.append(f"**Booking email.** The kit uses {st['contact']['email']}. Confirm or provide a booking address.")
    if inp.get("city"):
        open_items.append(f"**City.** {inp['city']} comes from the submission. Confirm it matches the profiles.")
    if not inp.get("photo_url"):
        open_items.append("**Photo.** No press photo was supplied, so the hero is typographic. Send a landscape press photo to add it.")
    open_items.append("**Press quotes, shows, riders, manager, label.** None supplied, so those sections are omitted rather than filled.")
    for plat, lst in facts["platforms"].items():
        if plat in ("apple", "spotify") and len(lst) > 1:
            open_items.append(f"**Two {plat.title()} profiles** ({', '.join(x['profile'] for x in lst)}) split the catalog. Ask the platform or distributor to merge them.")
    # spotify vs apple release-date conflicts
    apple_dates = {norm_title(r["release"]): r["date"] for r in facts["catalog"]}
    for s in facts["platforms"]["spotify"]:
        for rl in s.get("releases", []):
            ad = apple_dates.get(norm_title(rl["title"]))
            if ad and rl.get("date") and abs((datetime.date.fromisoformat(ad) - datetime.date.fromisoformat(rl["date"][:10])).days) > 30:
                open_items.append(f"**Release date conflict** for \"{rl['title']}\": Apple Music {ad}, Spotify {rl['date'][:10]}. The kit uses Apple's date.")
    st["facts"] = facts
    st["platform_links"] = list({l["url"]: l for l in links}.values())
    st["credits"] = [{"label": "Artist", "value": " / ".join(x for x in [st["artist"].get("alias"), st["artist"]["name"]] if x)}] + credits[:3]
    st["open_items"] = open_items
    st["phase_done"] = ["extract"]
    st["sources"] = [[f"{j['platform']} data", j["url"], datetime.date.today().isoformat()] for j in jobs if j.get("ok")]
    return {"state": st, "previews": sel}

# ---------------------------------------------------------------- engagement
def engagement(state):
    st = copy.deepcopy(state)
    pl = st["facts"]["platforms"]
    cols = ["Platform", "Followers / subscribers", "Reach", "Likes", "Comments", "Shares", "Engagement rate"]
    rows, comps, with_data = [], [], 0
    for ch in pl["youtube"]:
        views, likes, com, subs = ch.get("views"), ch.get("likes"), ch.get("comments"), ch.get("subs")
        rate = ((likes or 0) + (com or 0)) / views if (views and likes is not None and com is not None) else None
        if rate is not None:
            with_data += 1
            comps.append({"rate": rate, "comment_ratio": (com / subs) if subs else None, "cadence": ch.get("posts_30d")})
        rows.append([f"YouTube: {ch['title']}", subs if subs is not None else "not shown", f"{ch.get('videos', '?')} videos, {views if views is not None else '?'} total views",
                     likes if likes is not None else "not captured", com if com is not None else "not captured", "not public",
                     f"{rate*100:.1f}%" if rate is not None else "n/a"])
    for s in pl["spotify"]:
        rows.append([f"Spotify: {s['profile']}", s["followers"] if s.get("followers") is not None else "not shown", "n/a", "n/a", "n/a", "n/a", "n/a"])
    for a in pl["apple"]:
        rows.append([f"Apple Music: {a['profile']}", "no public counts", "no public counts", "n/a", "n/a", "n/a", "n/a"])
    for o in pl["other"]:
        rows.append([o["platform"].title(), o.get("followers") if o.get("followers") is not None else "not captured", "", "", "", "", ""])
    en = {"status": "insufficient_data", "columns": cols, "rows": rows, "details": [],
          "formula": "Formula: per platform, engagement rate = (average likes + comments + shares per recent post) ÷ followers; plus comment-to-follower ratio and posts per 30 days; the 0 to 100 score is a weighted blend (engagement 50%, comment ratio 20%, cadence 20%, growth 10%) with the inputs shown beside it.",
          "unlock": "To unlock a real score: provide Instagram, TikTok and SoundCloud handles, or connect them in the n8n workflow."}
    if with_data < 2:
        en["summary"] = (f"Only {with_data} platform exposes enough data to calculate engagement. By the EPK Agent rule (fewer than two platforms with data means \"Insufficient data\"), "
                         "the composite 0 to 100 score is not calculated and no audience numbers are printed in the kit.")
    else:
        w = {"eng": 0.5, "com": 0.2, "cad": 0.2}
        sc = {"eng": [], "com": [], "cad": []}
        for c in comps:
            sc["eng"].append(min(c["rate"] / 0.06, 1))
            if c["comment_ratio"] is not None: sc["com"].append(min(c["comment_ratio"] / 0.01, 1))
            if c.get("cadence") is not None: sc["cad"].append(min(c["cadence"] / 8, 1))
        parts = {k: statistics.mean(v) for k, v in sc.items() if v}
        tw = sum(w[k] for k in parts)
        en["status"] = "scored"
        en["score"] = round(100 * sum(w[k] * parts[k] for k in parts) / tw)
        en["summary"] = f"Engagement score {en['score']} of 100 across {with_data} platforms. Inputs are in the table; growth is not scored without two snapshots."
    st["engagement"] = en
    return st

# ---------------------------------------------------------------- apply_analysis
def apply_analysis(state, analyst, audio):
    st = copy.deepcopy(state)
    cat = st["facts"]["catalog"]
    tags = {}
    for r in cat:
        if r.get("genre"):
            tags[r["genre"]] = tags.get(r["genre"], 0) + 1
    years = sorted({r["date"][:4] for r in cat})
    rows = [{"track": r["track"], "key": r["key"], "key_conf": r["key_conf"], "bpm_detected": r["bpm_detected"], "bpm_felt": r["bpm_felt"], "centroid": r["centroid"]} for r in (audio or {}).get("sound_rows", [])]
    clean = lambda lst, n, m: [str(x)[:m] for x in (lst or [])][:n]
    st["analysis"] = {
        "sound_rows": rows, "wave": (audio or {}).get("wave", []),
        "wave_caption": (audio or {}).get("wave_caption", "30-second preview"),
        "year_span": f"{years[0]} to {years[-1]}" if years else "",
        "genre_tags": [k for k, _ in sorted(tags.items(), key=lambda kv: -kv[1])],
        "themes": clean(analyst.get("themes"), 5, 60), "mood": clean(analyst.get("mood"), 6, 40), "brand_fit": clean(analyst.get("brand_fit"), 5, 120),
        "reading": clean(analyst.get("reading"), 6, 400),
        "lead": str(analyst.get("lead", ""))[:240] or f"Analysis of 30-second previews from {len(rows)} releases.",
        "method": f"{len(rows)} thirty-second preview clips decoded to mono WAV and analyzed with librosa (beat tracking, chroma key estimate, spectral centroid, RMS). Previews are short, so everything here is indicative.",
    }
    st["phase_done"] = sorted(set(st.get("phase_done", [])) | {"analyze"}, key=PHASES.index)
    return st

# ---------------------------------------------------------------- assemble
def _stats(st, d, k):
    cat = st["facts"]["catalog"]
    albums = d["albums"]
    rows = (st.get("analysis") or {}).get("sound_rows", [])
    med = f"~{round(statistics.median(r['bpm_felt'] for r in rows))}" if rows else None
    profiles = len({r["profile"] for r in cat})
    years = sorted({r["date"][:4] for r in cat})
    span = f"{years[0]} to {years[-1]}" if len(years) > 1 else (years[0] if years else "")
    first = min(albums, key=lambda a: a["date"]) if albums else None
    inst = [a for a in albums if "instrumental" in a["title"].lower()]
    if k == "booking":
        return [{"value": d["releases"], "label": "Releases"}, {"value": d["recordings"], "label": "Recordings"},
                {"value": med or span, "label": "Median BPM, half-time pocket" if med else "Catalog span"}, {"value": len(albums), "label": "Albums"}]
    if k == "brand":
        return [{"value": str(sum(a["tracks"] for a in inst)) if inst else str(d["recordings"]), "label": "Full-length instrumentals" if inst else "Recordings"},
                {"value": d["releases"], "label": "Releases"}, {"value": med or str(len(albums)), "label": "Median BPM" if med else "Albums"}, {"value": span, "label": "Catalog span"}]
    return [{"value": d["releases"], "label": "Releases on streaming"}, {"value": d["recordings"], "label": "Recordings"},
            {"value": (MONTHS[int(first["date"][5:7]) - 1] + " " + first["date"][:4]) if first else span, "label": f"First album, {first['title']}" if first else "Catalog span"},
            {"value": str(profiles), "label": "Artist profiles"} if profiles > 1 else {"value": span, "label": "Catalog span"}]

def _featured(st, d):
    links = st.get("platform_links", [])
    def link_for(profile):
        for l in links:
            if l["label"] == "Apple Music" and l["handle"] == profile: return l["url"], "Listen on Apple Music"
        for l in links:
            if l["label"] == "Spotify" and l["handle"] == profile: return l["url"], "Listen on Spotify"
        l = links[0] if links else {"url": "#", "label": "Listen"}
        return l["url"], "Listen"
    allrel = sorted(d["albums"] + d["singles"], key=lambda x: x["date"], reverse=True)
    pick = []
    if allrel: pick.append(("latest", allrel[0]))
    for a in sorted(d["albums"], key=lambda x: x["date"]):
        if len(pick) < 3 and a is not allrel[0]: pick.append(("album", a))
    for s in allrel[1:]:
        if len(pick) < 3 and s not in [p[1] for p in pick]: pick.append(("single", s))
    cards = []
    for kind, r in pick[:3]:
        url, lab = link_for(r["profile"])
        meta = f"Latest · {r['format']} · {r['date'][:4]}" if kind == "latest" else f"{r['format']} · {r['date'][:4]}"
        n = r["tracks"]
        text = f"{n} track{'s' if n != 1 else ''}, {human_date(r['date'])}." if r["format"] == "Album" else f"{human_date(r['date'])}."
        cards.append({"art_text": (r["title"] if len(r["title"]) <= 16 else r["profile"]), "meta": meta, "title": r["title"], "text": text, "url": url, "link_label": lab})
    return cards

def assemble(state, w):
    st = copy.deepcopy(state)
    d = derive(st)
    a = st["artist"]
    nick = a.get("alias") or a["name"]
    targets = {"general": ("listen", "book", "Contact"), "booking": ("listen", "book", "Booking"), "media": ("about", "book", "Press"), "brand": ("music", "book", "Partnership")}
    views = {}
    for k in st.get("audiences", ["general", "booking", "media", "brand"]):
        v = w["views"][k]
        t1, t2, subj = targets[k]
        views[k] = {**{x: v[x] for x in ("kicker", "tagline", "cta1", "cta2", "about_heading", "about_pull", "about_body", "contact_title", "contact_text", "contact_btn")},
                    "cta1_target": t1, "cta2_target": t2, "contact_subject": f"{subj} inquiry — {nick}", "stats": _stats(st, d, k)}
        if k == "media":
            views[k]["angles"] = [{"h": x["h"], "p": x["p"]} for x in v.get("angles", [])][:3]
    st["copy"] = {"meta_description": w["meta_description"][:300], "bio_short": w["bio_short"], "bio_std": w["bio_std"], "bio_long": w["bio_long"], "views": views}
    st["storyline"] = w["storyline"]
    st.pop("_writer", None)
    st["featured"] = _featured(st, d)
    st["phase_done"] = sorted(set(st.get("phase_done", [])) | {"write"}, key=PHASES.index)
    return st

# ---------------------------------------------------------------- summary
def summary(state):
    """Compact, facts-only view of the state for LLM prompts. Counts come from code, never from a model."""
    d = derive(state)
    cat = state["facts"]["catalog"]
    an = state.get("analysis") or {}
    rows = an.get("sound_rows", [])
    felt = [r["bpm_felt"] for r in rows]
    tags = {}
    for r in cat:
        if r.get("genre"): tags[r["genre"]] = tags.get(r["genre"], 0) + 1
    dates = sorted(r["date"] for r in cat) or [""]
    def copy_paths(node, prefix=""):
        out = []
        if isinstance(node, dict):
            for k, v in node.items(): out += copy_paths(v, f"{prefix}/{k}")
        elif isinstance(node, list) and node and isinstance(node[0], dict):
            for i, v in enumerate(node): out += copy_paths(v, f"{prefix}/{i}")
        else:
            out.append(prefix)
        return out
    return {
        "artist": state["artist"], "contact_email": state["contact"]["email"], "audiences": state.get("audiences", []),
        "counts": {"releases": d["releases"], "recordings": d["recordings"], "albums": [{"title": a["title"], "date": a["date"], "tracks": a["tracks"], "profile": a["profile"]} for a in d["albums"]],
                   "singles": len(d["singles"]), "first_date": dates[0], "last_date": dates[-1], "profiles": sorted({r["profile"] for r in cat}),
                   "single_titles": [f"{s['title']} ({s['date'][:4]}, {s['profile']})" for s in d["singles"]][:40]},
        "genre_tags": [k for k, _ in sorted(tags.items(), key=lambda kv: -kv[1])],
        "sound": {"clips": len(rows), "minor": sum("minor" in r["key"] for r in rows), "bpm_min": round(min(felt)) if felt else None, "bpm_max": round(max(felt)) if felt else None,
                  "bpm_median": round(statistics.median(felt)) if felt else None, "rows": [{"track": r["track"], "key": r["key"], "bpm_felt": round(r["bpm_felt"]), "centroid": r["centroid"]} for r in rows]},
        "credits": state.get("credits", []), "platforms": [f"{l['label']}: {l['handle']}" for l in state.get("platform_links", [])],
        "engagement_status": (state.get("engagement") or {}).get("status", "unknown"),
        "input": {k: state.get("input", {}).get(k) for k in ("bio_basis", "edit_notes", "notes", "city")},
        "themes": an.get("themes", []), "phase_done": state.get("phase_done", []),
        "copy_paths": copy_paths(state.get("copy", {}))[:80], "writer_feedback": state.get("_writer", {}),
    }

# ---------------------------------------------------------------- audit
def _allowed_numbers(st):
    d = derive(st)
    nums = set(re.findall(r"\d+(?:\.\d+)?", str([[r["date"], r["release"], r["track"], r["sec"]] for r in st["facts"]["catalog"]])))
    nums |= set(re.findall(r"\d+(?:\.\d+)?", str(st["facts"]["platforms"]) + str(st.get("analysis", {}).get("sound_rows", [])) + str(st.get("input", {}))))
    nums |= {str(d["releases"]), str(d["recordings"]), str(len(d["albums"])), str(len(d["singles"])), str(d["in_1_to_2_min"])}
    for r in d["albums"] + d["singles"]:
        nums.add(str(r["tracks"]))
    rows = (st.get("analysis") or {}).get("sound_rows", [])
    if rows:
        felt = [r["bpm_felt"] for r in rows]
        nums |= {str(round(min(felt))), str(round(max(felt))), str(round(statistics.median(felt))), str(len(rows)), str(sum("minor" in r["key"] for r in rows))}
    nums |= {"50", "150", "300", "10", "100", "2"}  # structural: word-count labels, "1 to 2 minutes"
    return nums

def _texts(st):
    c = st["copy"]
    t = [c["bio_short"], *c["bio_std"], *c["bio_long"], st["storyline"].get("pitch", ""), st["storyline"].get("tagline", ""), st["storyline"].get("headline", "")]
    for v in c["views"].values():
        t += [v["tagline"], v["about_pull"], *v["about_body"], v["contact_text"], v["contact_title"], *(a["p"] for a in v.get("angles", []))]
    t += [b["story"] for b in st["storyline"].get("beats", [])]
    return [re.sub(r"<[^>]+>", "", x) for x in t if x]

def audit(state):
    st = state
    F = []
    plain = "\n".join(_texts(st))
    allowed = _allowed_numbers(st)
    for n in sorted(set(re.findall(r"(?<![\w.])\d+(?:\.\d+)?(?![\w])", plain))):
        if n not in allowed:
            F.append({"severity": "fail", "check": "unsupported_number", "detail": f"\"{n}\" appears in copy but not in the source facts"})
    low = plain.lower()
    for b in BANNED:
        if b in low:
            F.append({"severity": "fail", "check": "banned_phrase", "detail": b})
    if PLACEHOLDER.search(plain):
        F.append({"severity": "fail", "check": "placeholder", "detail": "placeholder text in copy"})
    wc = lambda s: len(re.sub(r"<[^>]+>", "", s).split())
    c = st["copy"]
    if not 35 <= wc(c["bio_short"]) <= 65: F.append({"severity": "warn", "check": "length", "detail": f"short bio is {wc(c['bio_short'])} words (target 50)"})
    sw = sum(wc(p) for p in c["bio_std"])
    if not 110 <= sw <= 190: F.append({"severity": "warn", "check": "length", "detail": f"standard bio is {sw} words (target 150)"})
    lw = sum(wc(p) for p in c["bio_long"])
    if not 230 <= lw <= 380: F.append({"severity": "warn", "check": "length", "detail": f"long bio is {lw} words (target 300)"})
    if st["artist"]["name"].split()[0].lower() not in c["bio_short"].lower():
        F.append({"severity": "fail", "check": "name", "detail": "artist name missing from short bio"})
    if not EMAIL.match(st["contact"]["email"]): F.append({"severity": "fail", "check": "email", "detail": "invalid contact email"})
    for b in st["storyline"].get("beats", []):
        if not b.get("proof"): F.append({"severity": "fail", "check": "proof", "detail": f"storyline beat \"{b.get('beat')}\" has no proof"})
    if not st.get("input", {}).get("email_confirmed"):
        F.append({"severity": "warn", "check": "email_unconfirmed", "detail": "contact email not confirmed by the artist"})
    fails = [f for f in F if f["severity"] == "fail"]
    return {"pass": not fails, "verdict": "PASS" if not F else ("BLOCK" if len(fails) >= 3 else "WARN"), "findings": F}

# ---------------------------------------------------------------- patch
ALLOW = [r"^/artist/(name|alias|city|genres|types)$", r"^/contact/email$", r"^/copy/.+", r"^/storyline/.+", r"^/featured(/\d+)?(/.+)?$", r"^/credits(/\d+)?(/.+)?$",
         r"^/platform_links(/\d+)?(/.+)?$", r"^/links(/\d+)?(/.+)?$", r"^/input/.+", r"^/open_items(/\d+)?$", r"^/audiences$"]
PATH_PHASE = [(r"^/(links|input)", "extract"), (r"^/artist", "write"), (r"^/storyline", "render"), (r"^/copy", "render"), (r"^/(contact|featured|credits|platform_links|open_items|audiences)", "render")]
MAX_STR = 4000

def _ptr(doc, path, create=False):
    parts = [p.replace("~1", "/").replace("~0", "~") for p in path.strip("/").split("/")]
    cur = doc
    for p in parts[:-1]:
        cur = cur[int(p)] if isinstance(cur, list) else cur.setdefault(p, {}) if create else cur[p]
    return cur, parts[-1]

def patch(state, ops, planner_rerun="none"):
    st = copy.deepcopy(state)
    applied, rejected = [], []
    for op in ops or []:
        path, kind = op.get("path", ""), op.get("op")
        reason = None
        if kind not in ("add", "replace", "remove"): reason = "unknown op"
        elif not any(re.match(a, path) for a in ALLOW): reason = "path not editable"
        elif re.match(r"^/(facts|qa|artifacts|version|submission_id|phase_done|history)", path): reason = "protected path"
        elif kind != "remove" and (len(str(op.get("value", ""))) > MAX_STR): reason = "value too long"
        elif path == "/contact/email" and not EMAIL.match(str(op.get("value", ""))): reason = "invalid email"
        if reason:
            rejected.append({**op, "reason": reason}); continue
        try:
            parent, key = _ptr(st, path, create=(kind == "add"))
            if isinstance(parent, list):
                i = len(parent) if key == "-" else int(key)
                if kind == "add": parent.insert(i, op["value"])
                elif kind == "replace": parent[i] = op["value"]
                else: parent.pop(i)
            else:
                if kind == "remove": parent.pop(key)
                elif kind == "replace" and key not in parent: raise KeyError(key)
                else: parent[key] = op["value"]
            applied.append(op)
        except (KeyError, IndexError, ValueError, TypeError) as e:
            rejected.append({**op, "reason": f"path error: {e}"})
    implied = [ph for op in applied for pat, ph in PATH_PHASE if re.match(pat, op["path"])]
    cands = implied + ([planner_rerun] if planner_rerun in PHASES else [])
    rerun = min(cands, key=PHASES.index) if cands else "none"
    return {"state": st, "applied": applied, "rejected": rejected, "rerun_from": rerun}

def next_incomplete(state):
    done = set(state.get("phase_done", []))
    for p in PHASES:
        if p not in done: return p
    return "render"
