"""Stage 3: discography + Sound Summary™ + Gate G4. Spec §Stage 3. Pure functions, fixed sort keys."""
from __future__ import annotations

import re
import statistics

from epk_lib import cfg, fmt_date, fmt_int, mmss, norm_title, round_half_up

SRC_RANK = {s: i for i, s in enumerate(["apple", "spotify", "youtube", "soundcloud", "other"])}
STOP = {"the", "a", "an", "of", "and", "to", "in", "on", "it", "my", "me", "is", "i", "you", "for", "feat", "ft", "with",
        "tho", "his", "her", "we", "us", "be", "at", "by", "no", "so", "do", "dont", "im", "its", "that", "this",
        "did", "get", "got", "let", "can", "will", "just", "all", "one", "how", "what", "when", "where", "who", "why", "out", "into", "there", "your", "our", "are", "was", "not", "but", "ever", "never"}


def classify(tracks: int, labelled: str | None) -> str:
    c = cfg()["catalog"]["classify"]
    lab = (labelled or "").lower()
    if lab == "credit":
        return "credit"
    if tracks >= c["album_min_tracks"] or lab == "album" and tracks >= c["ep_tracks"][0]:
        return "album"
    if c["ep_tracks"][0] <= tracks <= c["ep_tracks"][1] or lab == "ep":
        return "ep"
    return "single"


def build_catalog(snap: dict, names: list[str], ledger, fetched_at: str) -> dict:
    keep = {re.sub(r"\W", "", n.lower()) for n in names if n}
    rows = [r for r in snap.get("catalog_rows") or [] if not r.get("profile") or re.sub(r"\W", "", r["profile"].lower()) in keep]
    rows = sorted(rows, key=lambda r: (SRC_RANK.get(r.get("source", "apple"), 9), r.get("date") or "", r.get("release") or "", r.get("track_number") or 0, r.get("track") or ""))
    conflicts = []

    # releases: group per (title, date) within the best source; secondary sources only add unmatched releases
    groups = {}
    for r in rows:
        key = (norm_title(r.get("release")), r.get("source", "apple"))
        groups.setdefault(key, []).append(r)
    releases = {}
    for (nt, src), g in sorted(groups.items(), key=lambda kv: (SRC_RANK.get(kv[0][1], 9), kv[0][0])):
        date = min((x.get("date") or "")[:10] for x in g)
        if nt in releases:
            have = releases[nt]
            if date and have["date"] and date != have["date"]:
                conflicts.append({"code": "conflict_release_date", "message": f"Release date conflict for \"{have['title']}\": {have['source'].title()} {fmt_date(have['date'])}, {src.title()} {fmt_date(date)}. The kit uses {have['source'].title()}'s date.", "blocking": False})
            for k, v in (g[0].get("links") or {}).items():
                have["links"].setdefault(k, v)
            continue
        title = re.sub(r"\s*-\s*(EP|Single)$", "", g[0].get("release") or "")
        tracks = len({norm_title(x.get("track")) for x in g})
        links = {}
        for x in g:
            for k, v in (x.get("links") or {}).items():
                links.setdefault(k, v)
        releases[nt] = {"title": title, "format": classify(tracks, g[0].get("format")), "date": date, "tracks": tracks,
                        "duration_s": sum(int(round_half_up(x.get("sec") or 0)) for x in g), "label": g[0].get("label") if g[0].get("label_confirmed") else None,
                        "genre_tags": sorted({x.get("genre") for x in g if x.get("genre")}), "links": links, "cover_url": g[0].get("cover_url") or "",
                        "profile": g[0].get("profile") or "", "source": src}
    rel = sorted(releases.values(), key=lambda r: (r["date"] or "", r["title"].lower()), reverse=True)
    # newest first; ties title A-Z  (reverse sort flips title order, so re-sort ties)
    rel = sorted(rel, key=lambda r: (-int((r["date"] or "0000-00-00").replace("-", "")), r["title"].lower()))

    # recordings: same normalized title + duration within 2 s = one recording (earliest date kept)
    tol = cfg()["catalog"]["merge_duration_tolerance_s"]
    recs = []
    for r in sorted(rows, key=lambda r: ((r.get("date") or ""), SRC_RANK.get(r.get("source", "apple"), 9))):
        nt, sec = norm_title(r.get("track")), r.get("sec") or 0
        if any(x["nt"] == nt and abs(x["sec"] - sec) <= tol for x in recs):
            continue
        recs.append({"nt": nt, "sec": sec, "title": r.get("track"), "date": (r.get("date") or "")[:10], "genre": r.get("genre")})

    # credits on others' releases (snapshot + Q-PROD / Q-WRITE answers are merged by stage5)
    credits = sorted([c for c in snap.get("credits") or [] if c.get("title")], key=lambda c: (-(int((c.get("date") or "0000-00-00")[:10].replace("-", "") or 0)), c["title"].lower()))
    counts = {"releases_total": len(rel), "recordings_total": len(recs),
              "albums": sum(r["format"] == "album" for r in rel), "eps": sum(r["format"] == "ep" for r in rel),
              "singles": sum(r["format"] == "single" for r in rel), "credits": len(credits),
              "first_release_date": min((r["date"] for r in rel if r["date"]), default=None),
              "latest_release_date": max((r["date"] for r in rel if r["date"]), default=None),
              "profiles": sorted({r["profile"] for r in rel if r["profile"]})}

    # facts
    src_url = (snap.get("sources") or [{}])[0].get("url", "")
    for i, r in enumerate(rel, 1):
        ledger.add(f"release_{i}", {"title": r["title"], "format": r["format"], "date": r["date"], "tracks": r["tracks"]}, r["source"], fetched_at, src_url)
    for k in ("releases_total", "recordings_total", "albums", "eps", "singles", "first_release_date", "latest_release_date"):
        if counts[k] is not None:
            ledger.add(k, counts[k], "computed", fetched_at, "catalog")
    for i, c in enumerate(credits, 1):
        ledger.add(f"credit_{i}", {k: c.get(k) for k in ("title", "artist", "role", "date")}, c.get("source", "platform"), c.get("fetched_at") or fetched_at, c.get("link", ""))
    for i, t in enumerate((snap.get("spotify") or {}).get("top_tracks") or [], 1):
        ledger.add(f"popular_{i}", t if isinstance(t, str) else t.get("title"), "spotify", (snap.get("spotify") or {}).get("fetched_at") or fetched_at)
    if len(counts["profiles"]) > 1:
        conflicts.append({"code": "split_profiles", "message": f"The catalog is split across {len(counts['profiles'])} artist profiles ({', '.join(counts['profiles'])}). Ask the distributor to merge them so counts combine.", "blocking": False})
    return {"releases": rel, "recordings": recs, "credits": credits, "counts": counts, "conflicts": conflicts}


def band(value, table):
    for limit, word in table:
        if limit is None or value < limit:
            return word
    return table[-1][1]


def sound_summary(snap: dict, cat: dict, ledger, fetched_at: str) -> dict:
    S = cfg()["sound"]
    pv = list(snap.get("previews") or [])[: S["max_previews"]]
    table = []
    for p in pv:
        det = float(p.get("bpm_detected") or p.get("bpm") or 0)
        felt = det / 2 if det > S["halve_bpm_above"] else det
        key = p.get("key") or ""
        mode = p.get("mode") or ("minor" if "minor" in key.lower() else "major" if key else "")
        conf = float(p.get("key_conf") if p.get("key_conf") is not None else 0)
        table.append({"title": p.get("title") or p.get("track"), "key": key, "mode": mode, "key_conf": round_half_up(conf, 2),
                      "low_confidence": conf < S["min_key_conf"], "bpm_detected": round_half_up(det, 1), "bpm_felt": round_half_up(felt, 1),
                      "halved": det > S["halve_bpm_above"], "brightness_hz": int(round_half_up(p.get("brightness_hz") or p.get("centroid") or 0)),
                      "rms": p.get("rms")})
    table.sort(key=lambda t: (t["title"] or "").lower())
    out = {"previews": table, "bands": {}, "one_liner": "", "method_note": S["method_note"].replace("{N}", str(len(table))),
           "themes": [], "shown": False, "lane_counts": {}}
    # lane: top 3 platform genre tags by count, ties A-Z (counted over recordings)
    tags = {}
    for r in cat["recordings"]:
        if r.get("genre"):
            tags[r["genre"]] = tags.get(r["genre"], 0) + 1
    lane = [k for k, _ in sorted(tags.items(), key=lambda kv: (-kv[1], kv[0]))][: S["lane_top"]]
    out["lane_counts"] = {k: tags[k] for k in lane}
    # themes from titles: words in >= 2 distinct titles
    wc = {}
    for t in {r["title"] for r in cat["recordings"] if r.get("title")}:
        for w in set(re.findall(r"[a-z']+", t.lower())):
            w = w.strip("'")
            if len(w) > 2 and w not in STOP:
                wc[w] = wc.get(w, 0) + 1
    out["themes"] = [w for w, n in sorted(wc.items(), key=lambda kv: (-kv[1], kv[0])) if n >= S["theme_min_titles"]][:5]
    if len(table) < S["min_previews"]:
        out["hidden_reason"] = f"{len(table)} previews analyzed (needs {S['min_previews']}); Sound block hidden, not guessed."
        return out
    conf = [t for t in table if not t["low_confidence"] and t["mode"]]
    minor_share = (sum(t["mode"] == "minor" for t in conf) / len(conf)) if conf else None
    m = S["mood"]
    mood = (m["words"][0] if minor_share is not None and minor_share >= m["minor_ge"] else
            m["words"][1] if minor_share is not None and minor_share <= m["major_le"] else m["words"][2])
    felt = statistics.median(t["bpm_felt"] for t in table)
    bright = statistics.median(t["brightness_hz"] for t in table)
    secs = [r["sec"] for r in cat["recordings"] if r.get("sec")]
    med_len = statistics.median(secs) if secs else 0
    bpm = int(round_half_up(felt))
    bands = {"mood": mood, "tempo": band(felt, S["tempo"]), "texture": band(bright, S["texture"]), "length": band(med_len, S["length"]),
             "lane": lane, "minor_confident": f"{sum(t['mode'] == 'minor' for t in conf)} of {len(conf)}",
             "minor_share_pct": int(round_half_up((minor_share or 0) * 100)), "median_felt_bpm": bpm,
             "median_brightness_hz": int(round_half_up(bright)), "median_length": mmss(med_len)}
    lane2 = "/".join(lane[:2]) if len(lane) >= 2 else (lane[0] if lane else "")
    line = (S["template"].replace("{Texture}", bands["texture"].capitalize()).replace("{Mood}", mood)
            .replace("{Lane1}/{Lane2}", lane2).replace("{Tempo}", bands["tempo"]).replace("{BPM}", str(bpm)).replace("{Length}", bands["length"]))
    line = re.sub(r"\s+", " ", line)
    out.update(bands=bands, one_liner=line, shown=True)
    ledger.add("sound_one_liner", line, "computed", fetched_at, "previews")
    ledger.add("sound_bands", {k: v for k, v in bands.items() if k in ("mood", "tempo", "texture", "length")}, "computed", fetched_at, "previews")
    ledger.add("sound_median_bpm", bpm, "computed", fetched_at, "previews")
    ledger.add("sound_previews_n", len(table), "computed", fetched_at, "previews")
    if out["themes"]:
        ledger.add("title_themes", out["themes"], "computed", fetched_at, "catalog titles")
    if lane:
        ledger.add("genre_lane", lane, "computed", fetched_at, "catalog genre tags")
    return out


def g4(cat: dict, sound: dict) -> dict:
    if cat["counts"]["releases_total"] < 1:
        return {"status": "fail", "reason": "no release found"}
    return {"status": "pass" if sound["shown"] else "pass_sound_hidden", "reason": sound.get("hidden_reason")}
