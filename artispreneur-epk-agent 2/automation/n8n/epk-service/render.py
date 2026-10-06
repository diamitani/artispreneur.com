"""EPK renderer: state JSON in, self-contained HTML out. Deterministic, no network, no LLM.

Usage:  python render.py state.json out.html
Used by app.py (POST /render) and by the n8n core pipeline.
"""
import html, json, re, sys, statistics
from pathlib import Path

CSS = (Path(__file__).parent / "epk.css").read_text()
E = html.escape

def _paras(items):
    return "".join(f"<p>{x}</p>" for x in items)

def _stat(v, l):
    return f'<div class="stat"><b class="stat__value">{E(str(v))}</b><span class="stat__label">{E(l)}</span></div>'

def derive(state):
    """Counts and lists computed from catalog rows, never from model output."""
    rows = [r for r in state["facts"]["catalog"]]
    releases = {}
    for r in rows:
        key = (r["profile"], r["release"])
        releases.setdefault(key, {"profile": r["profile"], "title": r["release"], "format": r["format"], "date": r["date"], "tracks": 0})
        releases[key]["tracks"] += 1
    rel = list(releases.values())
    albums = [x for x in rel if x["format"] == "Album"]
    singles = sorted([x for x in rel if x["format"] != "Album"], key=lambda x: x["date"], reverse=True)
    recordings = sum(1 for r in rows if not r.get("dupe"))
    secs = [r["sec"] for r in rows]
    return {
        "releases": len(rel), "albums": albums, "singles": singles,
        "recordings": recordings,
        "in_1_to_2_min": sum(1 for s in secs if 60 <= s <= 120),
        "median_sec": statistics.median(secs) if secs else 0,
    }

def wave_svg(a):
    wave = a.get("wave") or []
    if not wave:
        return ""
    bars = "".join(f'<rect x="{i*6}" y="{50-h*46:.1f}" width="3.4" height="{h*92:.1f}" rx="1.7"/>' for i, h in enumerate(wave))
    cap = E(a.get("wave_caption", "30-second preview"))
    return (f'<svg class="wave" viewBox="0 0 576 100" role="img" aria-label="Waveform of {cap}, drawn from the audio" '
            f'preserveAspectRatio="none">{bars}</svg><p class="note">{cap}, drawn from the audio.</p>')

def sound_section(state, d):
    a = state.get("analysis") or {}
    rows = a.get("sound_rows") or []
    if not rows:
        return ""
    body = "".join(
        f'<tr><th scope="row">{E(r["track"])}</th><td>{E(r["key"])}</td><td>~{round(r["bpm_felt"])}</td>'
        f'<td><span class="meter" style="--w:{min(100, r["centroid"]/30):.0f}%"><i></i></span></td></tr>'
        for r in sorted(rows, key=lambda r: r["centroid"]))
    n = len(rows)
    minor = sum(1 for r in rows if "minor" in r["key"])
    lo = min(r["bpm_felt"] for r in rows); hi = max(r["bpm_felt"] for r in rows)
    med = statistics.median(r["bpm_felt"] for r in rows)
    years = a.get("year_span", "")
    tags = a.get("genre_tags", [])
    facts = [
        f"<li><b>Key:</b> the detector read {minor} of {n} clips as minor.</li>",
        f"<li><b>Tempo:</b> most clips sit between {lo:.0f} and {hi:.0f} BPM, median {med:.0f}.</li>",
        f"<li><b>Length:</b> {d['in_1_to_2_min']} of {len(state['facts']['catalog'])} listings run 1 to 2 minutes.</li>",
    ]
    if tags:
        facts.append(f"<li><b>Tags:</b> Apple Music files the catalog as {E(', '.join(tags))}.</li>")
    lead = E(a.get("lead", f"Analysis of 30-second previews from {n} releases{(' across ' + years) if years else ''}."))
    return (f'<section class="section"><div class="wrap"><h2 class="kicker section__title">The sound</h2><div class="sound"><div>'
            f'<p class="lead">{lead}</p><ul class="facts">{"".join(facts)}</ul>'
            f'<p class="note">Automated analysis of short previews. Tempo may be read at double speed; key is indicative.</p></div>'
            f'<div>{wave_svg(a)}<table class="tbl"><caption class="sr">Key, tempo and brightness for {n} sampled previews, darkest first</caption>'
            f'<thead><tr><th scope="col">Preview</th><th scope="col">Key</th><th scope="col">BPM</th><th scope="col">Brightness (darker to brighter)</th></tr></thead>'
            f'<tbody>{body}</tbody></table></div></div></div></section>')

def releases_section(state, d):
    art = ["red", "gold", "dark"]
    cards = ""
    for i, c in enumerate(state.get("featured", [])[:3]):
        cards += (f'<article class="card"><div class="card__art card__art--{art[i % 3]}"><span>{E(c["art_text"])}</span></div>'
                  f'<div class="card__body"><p class="card__meta">{E(c["meta"])}</p><h3 class="card__title">{E(c["title"])}</h3>'
                  f'<p class="card__text">{E(c["text"])}</p><a class="card__link" href="{E(c["url"])}">{E(c["link_label"])} →</a></div></article>')
    disco = "".join(f'<li class="disco__row"><span>{E(s["title"])}</span><span>Single · {s["date"][:4]}</span></li>' for s in d["singles"])
    credits = "".join(f'<div class="credit"><span class="credit__label">{E(c["label"])}</span>{E(c["value"])}</div>' for c in state.get("credits", []))
    return (f'<section class="section" id="music"><div class="wrap"><h2 class="kicker section__title">Featured releases</h2><div class="cards">{cards}</div>'
            f'<h3 class="kicker sub">Singles</h3><ul class="disco">{disco}</ul><div class="credits">{credits}</div></div></section>')

def links_section(state, title):
    tiles = "".join(f'<a class="tile" href="{E(l["url"])}"><span class="tile__name">{E(l["label"])}</span><span class="tile__handle">{E(l["handle"])}</span></a>' for l in state.get("platform_links", []))
    return f'<section class="section" id="listen"><div class="wrap"><h2 class="kicker section__title">{E(title)}</h2><div class="tiles">{tiles}</div></div></section>'

def hero(state, v):
    a = state["artist"]
    name = a["name"].split(" ", 1)
    name_html = "<br>".join(E(p) for p in name) if len(name) > 1 else E(a["name"])
    alias = f'<p class="hero__aka">{E(a["alias"])}</p>' if a.get("alias") else ""
    return (f'<header class="hero"><div class="wrap"><p class="kicker">{E(v["kicker"])}</p><h1 class="hero__name">{name_html}</h1>{alias}'
            f'<p class="hero__tag">{E(v["tagline"])}</p><div class="btn-row"><a class="btn btn--primary" href="#{v["cta1_target"]}">{E(v["cta1"])}</a>'
            f'<a class="btn btn--outline" href="#{v["cta2_target"]}">{E(v["cta2"])}</a></div></div></header>')

def stats(v):
    return '<section class="section section--tight" aria-label="Key facts"><div class="wrap"><div class="stats">' + "".join(_stat(s["value"], s["label"]) for s in v["stats"]) + "</div></div></section>"

def about(v):
    return (f'<section class="section" id="about"><div class="wrap bio"><div><h2 class="kicker">{E(v["about_heading"])}</h2><p class="bio__pull">{E(v["about_pull"])}</p></div>'
            f'<div class="bio__text">{_paras(v["about_body"])}</div></div></section>')

def contact(state, v):
    subj = v["contact_subject"].replace(" ", "%20")
    mail = state["contact"]["email"]
    return (f'<section class="section booking" id="book"><div class="wrap"><h2 class="kicker">Contact</h2><p class="booking__title">{E(v["contact_title"])}</p>'
            f'<p class="booking__text">{E(v["contact_text"])}</p><a class="btn btn--primary" href="mailto:{E(mail)}?subject={subj}">{E(v["contact_btn"])}</a></div></section>')

def angles(v):
    if not v.get("angles"): return ""
    cards = "".join(f'<article class="angle"><h3>{E(a["h"])}</h3><p>{E(a["p"])}</p></article>' for a in v["angles"])
    return f'<section class="section"><div class="wrap"><h2 class="kicker section__title">Story angles</h2><div class="angles">{cards}</div></div></section>'

def bios(state):
    c = state["copy"]
    return (f'<section class="section"><div class="wrap"><h2 class="kicker section__title">Bios, copy-ready</h2><div class="bios">'
            f'<article><h3>Short, 50 words</h3><p>{c["bio_short"]}</p></article><article><h3>Standard, 150 words</h3>{_paras(c["bio_std"])}</article></div></div></section>')

def themes(state):
    t = (state.get("analysis") or {}).get("themes", [])
    if not t: return ""
    chips = "".join(f'<span class="chip chip--solid">{E(x)}</span>' for x in t)
    return (f'<section class="section"><div class="wrap"><h2 class="kicker section__title">Mood and themes</h2><div class="chips">{chips}</div>'
            f'<p class="note">Themes are read from titles and sound, not stated by the artist.</p></div></section>')

PLAN = {
    "general": ["hero", "stats", "about", "releases", "sound", "links:Listen & follow", "contact"],
    "booking": ["hero", "stats", "about", "sound", "releases", "links:Listen", "contact"],
    "media": ["hero", "stats", "about", "angles", "bios", "releases", "contact"],
    "brand": ["hero", "stats", "about", "themes", "sound", "releases", "contact"],
}
LABELS = {"general": "General", "booking": "Booking", "media": "Media", "brand": "Brand & partnership"}

def build_view(state, key, d):
    v = state["copy"]["views"][key]
    out = ""
    for part in PLAN[key]:
        if part == "hero": out += hero(state, v)
        elif part == "stats": out += stats(v)
        elif part == "about": out += about(v)
        elif part == "releases": out += releases_section(state, d)
        elif part == "sound": out += sound_section(state, d)
        elif part.startswith("links:"): out += links_section(state, part.split(":", 1)[1])
        elif part == "angles": out += angles(v)
        elif part == "bios": out += bios(state)
        elif part == "themes": out += themes(state)
        elif part == "contact": out += contact(state, v)
    # per-view unique ids
    out = re.sub(r'id="(about|listen|music|book)"', lambda m: f'id="{m.group(1)}-{key}"', out)
    out = re.sub(r'href="#(about|listen|music|book)"', lambda m: f'href="#{m.group(1)}-{key}"', out)
    return out

def render(state):
    d = derive(state)
    a = state["artist"]
    keys = [k for k in ["general", "booking", "media", "brand"] if k in state["copy"]["views"]]
    panels = "".join(f'<div class="view" id="view-{k}" data-view="{k}">{build_view(state, k, d)}</div>' for k in keys)
    tabs = "".join(f'<button class="tab" role="tab" data-go="{k}" aria-controls="view-{k}">{LABELS[k]}</button>' for k in keys)
    title = f'{a["name"]} ({a["alias"]}) — Electronic Press Kit' if a.get("alias") else f'{a["name"]} — Electronic Press Kit'
    nm = a["name"].split(" ")
    logo = f'{E(nm[0])} <b>{E(" ".join(nm[1:]))}</b>' if len(nm) > 1 else E(a["name"])
    desc = E(state["copy"].get("meta_description", f'Press kit for {a["name"]}.'))
    return f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(title)}</title><meta name="description" content="{desc}">
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{desc}"><meta property="og:type" content="website">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Lato:wght@400;700;900&family=Playfair+Display:ital,wght@0,700;0,900;1,700&display=swap" rel="stylesheet">
<style>{CSS}</style></head><body>
<a class="skip" href="#main">Skip to content</a>
<nav class="nav" aria-label="Audience view"><div class="wrap"><div class="nav__logo">{logo}</div><div class="tabs" role="tablist" aria-label="Choose a view of this press kit">{tabs}</div></div></nav>
<main id="main">{panels}</main>
<footer class="footer"><div class="wrap"><span>© {state.get("year", 2026)} {E(a["name"])}{(" / " + E(a["alias"])) if a.get("alias") else ""}</span><span>Built with Artispreneur · <b>Art Means Business.</b></span></div></footer>
<script>
(function(){{document.documentElement.classList.add('js');var views=[].slice.call(document.querySelectorAll('.view')),tabs=[].slice.call(document.querySelectorAll('.tab'));
function show(k,push){{if(!document.getElementById('view-'+k))k='general';views.forEach(function(v){{v.classList.toggle('is-active',v.dataset.view===k)}});tabs.forEach(function(t){{t.setAttribute('aria-selected',t.dataset.go===k)}});if(push)history.replaceState(null,'','#'+k);}}
tabs.forEach(function(t){{t.addEventListener('click',function(){{show(t.dataset.go,true);window.scrollTo(0,0)}})}});
show((location.hash||'#general').slice(1),false);}})();
</script></body></html>'''

if __name__ == "__main__":
    st = json.load(open(sys.argv[1]))
    Path(sys.argv[2]).write_text(render(st))
