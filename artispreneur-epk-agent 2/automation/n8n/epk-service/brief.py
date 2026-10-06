"""Brief generator: state JSON in, enhanced brief (Markdown) out. Deterministic, no network, no LLM.

Every number is computed from state.facts.catalog or copied from state fields that earlier
pipeline steps wrote. Agents supply prose (bios, storyline text) but never counts or tables.
Usage: python brief.py state.json out.md
"""
import json, re, statistics, sys
from pathlib import Path
from render import derive

def md(t):
    return re.sub(r"<i>(.*?)</i>", r"*\1*", t)

def table(cols, rows):
    out = ["| " + " | ".join(cols) + " |", "|" + "---|" * len(cols)]
    out += ["| " + " | ".join(str(c) for c in r) + " |" for r in rows]
    return "\n".join(out)

def brief(state):
    a, c, d = state["artist"], state["copy"], derive(state)
    cat = state["facts"]["catalog"]
    an = state.get("analysis", {})
    sl = state.get("storyline", {})
    en = state.get("engagement", {})
    name = a["name"] + (f" ({a['alias']})" if a.get("alias") else "")
    L = []
    L += [f"# {name} — Enhanced EPK Brief", "",
          f"Built {state.get('built', '')}. Lead name: {a['name']}" + (f", a.k.a. {a['alias']}" if a.get("alias") else "") + f". Categories: {', '.join(state.get('categories', []))}.",
          "", "Every fact below traces to a source in the log at the end. Anything labelled \"analysis\" is a reading of the sound or titles, not an artist-stated fact.", "", "---", ""]
    # 1 storyline
    L += ["## 1. Storyline", "", sl.get("angle_note", ""), ""]
    L += [table(["Beat", "Story", "Proof"], [[b["beat"], b["story"], b["proof"]] for b in sl.get("beats", [])]), ""]
    L += [f"One-line pitch: {sl.get('pitch', '')}", "", f"Headline: {sl.get('headline', '')}", f"Tagline: {sl.get('tagline', '')}", "", "---", ""]
    # 2 bios
    L += ["## 2. Bios", "", "**Short (50 words)**", md(c["bio_short"]), "", "**Standard (150 words)**"]
    L += [md(p) + "\n" for p in c["bio_std"]]
    L += ["**Long (about 300 words)**"] + [md(p) + "\n" for p in c["bio_long"]] + ["---", ""]
    # 3 discography (all numbers computed)
    singles = d["singles"]
    prof_rows = []
    for prof in dict.fromkeys(r["profile"] for r in cat):
        al = [x for x in d["albums"] if x["profile"] == prof]
        sg = [x for x in singles if x["profile"] == prof]
        for x in al:
            prof_rows.append([prof, "Album", f"{x['title']} ({x['tracks']} tracks)", x["date"]])
        if sg:
            dates = sorted(x["date"] for x in sg)
            prof_rows.append([prof, f"{len(sg)} single" + ("s" if len(sg) != 1 else ""), ", ".join(x["title"] for x in sg[:5]) + (" and others" if len(sg) > 5 else ""), f"{dates[0]} to {dates[-1]}"])
    dupes = [r for r in cat if r.get("dupe")]
    L += [f"## 3. Discography ({d['releases']} releases, {d['recordings']} recordings)", "", "Full list with dates, durations and genre tags: the discography CSV.", "",
          table(["Profile", "Format", "Release", "Date"], prof_rows), ""]
    if dupes:
        L += [f"Note: {', '.join(r['track'] for r in dupes)} appear(s) as both an album track and a single, so {len(cat)} listings equal {d['recordings']} recordings.", ""]
    L += ["---", ""]
    # 4 sound
    rows = an.get("sound_rows", [])
    if rows:
        felt = [r["bpm_felt"] for r in rows]
        minor = sum(1 for r in rows if "minor" in r["key"])
        L += ["## 4. Sound and theme analysis", "", "Method: " + an.get("method", ""), ""]
        L += [table(["Preview", "Key", "Key confidence", "BPM (as detected)", "BPM (felt)", "Brightness (Hz)"],
                    [[r["track"], r["key"], f"{r.get('key_conf', 0):.2f}" + (" (low)" if r.get("key_conf", 1) < 0.6 else ""), r.get("bpm_detected", ""), f"~{round(r['bpm_felt'])}", r["centroid"]] for r in sorted(rows, key=lambda r: r["centroid"])]), ""]
        L += ["Reading (analysis):", ""]
        L += [f"- {minor} of {len(rows)} clips read as minor.", f"- Felt tempo range {min(felt):.0f} to {max(felt):.0f} BPM, median {statistics.median(felt):.0f}.",
              f"- {d['in_1_to_2_min']} of {len(cat)} listings run 1 to 2 minutes (median {int(d['median_sec'])//60}:{int(d['median_sec'])%60:02d})."]
        if an.get("genre_tags"):
            L += [f"- Genre tags (Apple Music): {', '.join(an['genre_tags'])}."]
        L += [f"- {x}" for x in an.get("reading", [])] + ["", "---", ""]
    # 5 engagement
    if en:
        L += ["## 5. Followers and engagement scorecard", "", en.get("summary", ""), "", table(en["columns"], en["rows"]), ""]
        L += en.get("details", []) + ["", en.get("formula", ""), "", en.get("unlock", ""), "", "---", ""]
    # 6 open items
    L += ["## 6. Open items and conflicts", ""] + [f"{i}. {x}" for i, x in enumerate(state.get("open_items", []), 1)] + ["", "---", ""]
    # 7 sources
    L += ["## 7. Sources log", "", table(["Fact", "Source", "Fetched"], state.get("sources", [])), "", state.get("sources_note", ""), ""]
    # QA footer
    qa = state.get("qa")
    if qa:
        L += ["---", "", f"## QA verdict: {qa['verdict']}", ""] + [f"- {f}" for f in qa.get("findings", [])] + [""]
    return "\n".join(L)

if __name__ == "__main__":
    Path(sys.argv[2]).write_text(brief(json.load(open(sys.argv[1]))))
