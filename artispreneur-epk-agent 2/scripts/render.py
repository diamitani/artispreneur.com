#!/usr/bin/env python3
"""Render an epk.v1 state into the kit: one HTML with the 4 audience views, plus one PDF per view.

Usage:
  python scripts/render.py state.json out_dir [--base <dir with the submission's images>] [--no-pdf]

The structure (sections, order, ids, classes) is fixed by the section contract and the view matrix in
config/epk.v1.json. A theme (assets/themes/<name>.css) changes only the look. Same state -> same HTML.
PDFs: Letter, Playwright/Chromium, max 4 pages per view (gate G7).
"""
from __future__ import annotations

import base64
import re
import sys
from pathlib import Path
from urllib.parse import quote

from epk_lib import E, ROOT, TEMPLATE, cfg, fmt_date, load, media_src, mmss, safe_url, theme, year_of

LABEL = {"spotify": "Spotify", "apple": "Apple Music", "youtube": "YouTube"}


def first_sentence(t: str) -> tuple[str, str]:
    m = re.match(r"(.+?[.!?][\"”]?)(\s+|$)(.*)", t or "", re.S)
    return (m.group(1), m.group(3)) if m else (t or "", "")


class View:
    def __init__(self, st: dict, view: str, base: Path, standalone: bool):
        self.st, self.v, self.base, self.standalone = st, view, base, standalone
        self.m = cfg()["view_matrix"][view]
        self.name = st["intake"]["artist_name"]
        self.p = view  # id prefix

    def id(self, s):
        return f"{self.p}-{s}"

    # ---------------------------------------------------------------- sections (fixed order)
    def nav(self):
        a = [("about", "About"), ("music", "Music"), ("listen", "Listen"), ("book", "Booking")]
        lis = "".join(f'<li><a href="#{self.id(h)}">{t}</a></li>' for h, t in a)
        return f'<nav class="nav" aria-label="{E(cfg()["view_labels"][self.v])} view"><div class="wrap"><span class="nav__name">{E(self.name)}</span><ul class="nav__links">{lis}</ul></div></nav>'

    def hero(self):
        it = self.st["intake"]
        ph = (self.st["files"] or {}).get("photo_landscape")
        src = media_src(ph["src"], self.base) if ph else None
        parts = self.name.split()
        nm = (E(" ".join(parts[:-1])) + f" <em>{E(parts[-1])}</em>") if len(parts) > 1 else f"<em>{E(self.name)}</em>"
        kicker = "Electronic Press Kit" + (" · " + E(" / ".join(it.get("genres") or [])) if it.get("genres") else "")
        tag = self.st["copy"]["bio"].get("tagline") or ""
        prim = self.m["primary"].replace("{artist}", self.name)
        ptarget = self.id("listen" if self.m["primary_target"] == "listen" else "book")
        second = ("Book " + self.name, self.id("book")) if self.m["primary_target"] == "listen" else ("Listen to the music", self.id("listen"))
        media = f'<div class="hero__media"><img src="{src}" alt="{E(ph.get("alt") or self.name + " press photo")}"></div>' if src else ""
        return (f'<header class="hero{"" if src else " hero--type"}"><div class="hero__body"><p class="label label--accent">{kicker}</p>'
                f'<h1 class="hero__name">{nm.strip()}</h1>' + (f'<p class="hero__tag">{E(tag)}</p>' if tag else "")
                + f'<div class="btn-row"><a class="btn btn--primary" href="#{ptarget}">{E(prim)}</a>'
                f'<a class="btn btn--outline" href="#{second[1]}">{E(second[0])}</a></div></div>{media}</header>')

    def stats(self):
        s = self.st.get("stats") or []
        if not s:
            return "<!-- STATS: hidden (no sourced facts) -->"
        tiles = "".join(f'<div class="stat"><b class="stat__value" data-fact="{E(x["fact_id"])}">{E(x["value"])}</b><span class="stat__label label">{E(x["label"])}</span></div>' for x in s)
        return f'<section class="section" aria-label="Key facts"><div class="wrap"><div class="stats" style="--stat-cols:{len(s)}">{tiles}</div></div></section>'

    def about(self):
        ln = self.m["bio"]
        slots = (self.st["copy"].get("slots") or {}).get(ln) or []
        groups = [["S1", "S2"], ["S3", "S4"], ["S5", "S6"]]
        paras = []
        for g in groups:
            t = " ".join(e["text"] for e in slots if e.get("slot") in g)
            if t:
                paras.append(t)
        if not paras:
            return "<!-- ABOUT: hidden (no audited bio) -->"
        pull, rest = first_sentence(paras[0])
        paras[0] = rest
        body = "".join(f"<p>{E(p)}</p>" for p in paras if p.strip())
        por = (self.st["files"] or {}).get("photo_portrait")
        src = media_src(por["src"], self.base) if por else None
        it = self.st["intake"]
        chips = [x for x in [it.get("city")] + (self.st["addons"].get("type_labels") or []) + (it.get("genres") or []) if x]
        side = (f'<img class="about__img" src="{src}" alt="{E(por.get("alt") or self.name)}">' if src
                else '<div class="chips">' + "".join(f'<span class="chip">{E(c)}</span>' for c in chips) + "</div>")
        return (f'<section class="section section--alt" id="{self.id("about")}"><div class="wrap"><p class="label label--accent">About</p>'
                f'<div class="about"><div class="about__text"><p class="pull">{E(pull)}</p>{body}</div><div>{side}</div></div></div></section>')

    def _link(self, r):
        links = r.get("links") or {}
        for k in cfg()["catalog"]["link_priority"]:
            if safe_url(links.get(k)):
                return links[k], f"Listen on {LABEL[k]}"
        prof = r.get("profile", "").lower()
        tiles = self.st["links"]
        for k in cfg()["catalog"]["link_priority"]:
            t = next((t for t in tiles if t["platform"] == k and t["handle"].lower() == prof), None) or next((t for t in tiles if t["platform"] == k), None)
            if t:
                return t["url"], f"Listen on {LABEL[k]}"
        return None, None

    def _card(self, r, kind):
        cov = r.get("cover") or ({"src": r["cover_url"]} if str(r.get("cover_url", "")).startswith("https://") else None)
        src = media_src(cov["src"], self.base) if cov else None
        art = (f'<img class="card__art" src="{src}" alt="{E(cov.get("alt") or r["title"] + " cover art")}">' if src
               else f'<div class="card__art card__art--type" aria-hidden="true">{E(r["title"])}</div>')
        meta = " · ".join(x for x in ["Latest" if kind == "latest" else None, r["format"].upper() if r["format"] == "ep" else r["format"].capitalize(), year_of(r["date"])] if x)
        card = (self.st["copy"].get("cards") or {}).get(r["title"])
        if card:
            text = card["text"]
        else:
            bits = [fmt_date(r["date"])]
            bits.append(f"{r['tracks']} tracks" if r["format"] in ("album", "ep") else (mmss(r["duration_s"]) if r.get("duration_s") else None))
            if r.get("label"):
                bits.append(r["label"])
            text = " · ".join(b for b in bits if b)
        url, lab = self._link(r)
        lk = f'<a class="card__link" href="{E(url)}">{E(lab)} →</a>' if url else ""
        return (f'<article class="card">{art}<div class="card__body"><p class="label">{E(meta)}</p>'
                f'<h3 class="card__title">{E(r["title"])}</h3><p class="card__text">{E(text)}</p>{lk}</div></article>')

    def music(self):
        D = cfg()["catalog"]["display"]
        rel = self.st["catalog"]["releases"]
        if not rel:
            return "<!-- MUSIC: hidden (no release) -->"
        latest = rel[0]
        albums = [r for r in rel if r["format"] in ("album", "ep") and r is not latest][: D["featured_albums_eps"]]
        cards = [self._card(latest, "latest")] + [self._card(r, "album") for r in albums]
        out = [f'<section class="section" id="{self.id("music")}"><div class="wrap"><div class="keep"><p class="label label--accent">Music</p><h2 class="h2">Featured releases</h2><div class="cards">{"".join(cards)}</div></div>']
        singles = [r for r in rel if r["format"] == "single" and r is not latest]
        cols = []
        if singles:
            rows = "".join(f'<li class="list__row"><span>{E(r["title"])}</span><span>{E(fmt_date(r["date"]))}</span></li>' for r in singles[: D["singles_rows"]])
            if len(singles) > D["singles_rows"]:
                sp = next((t for t in self.st["links"] if t["platform"] == "spotify"), None) or next((t for t in self.st["links"] if t["platform"] == "apple"), None)
                if sp:
                    rows += f'<li class="list__row list__row--more"><a href="{E(sp["url"])}">View all on {E(sp["label"])} →</a><span>{len(singles)} singles</span></li>'
            cols.append(f'<div><p class="label sub">Singles</p><ul class="list">{rows}</ul></div>')
        right = []
        pop = self.st["catalog"].get("popular") or []
        if pop:
            right.append('<p class="label sub">Popular on Spotify</p><ul class="list">' + "".join(f'<li class="list__row"><span>{i}. {E(t)}</span><span></span></li>' for i, t in enumerate(pop[: D["popular_rows"]], 1)) + "</ul>")
        cr = self.st["catalog"].get("credits") or []
        if cr:
            right.append('<p class="label sub">Credits</p><ul class="list">' + "".join(
                f'<li class="list__row"><span>{E(c["title"])}' + (f' — {E(c["artist"])}' if c.get("artist") else "") + f'</span><span>{E((c.get("role") or "").capitalize())}' + (f' · {E(year_of(c["date"]))}' if c.get("date") else "") + "</span></li>"
                for c in cr[: D["credits_rows"]]) + "</ul>")
        if right:
            cols.append("<div>" + "".join(right) + "</div>")
        if cols:
            out.append(f'<div class="cols">{"".join(cols)}</div>')
        out.append("</div></section>")
        return "".join(out)

    def sound(self):
        s = self.st["sound"]
        if not s.get("shown"):
            return f"<!-- SOUND SUMMARY: hidden ({E(s.get('hidden_reason') or 'not enough previews')}) -->"
        b = s["bands"]
        chips = "".join(f'<span class="bandchip"><b>{k}</b>{E(b[k.lower()])}</span>' for k in ("Mood", "Tempo", "Texture", "Length"))
        table = ""
        if self.m["sound_table"]:
            rows = "".join(f'<tr><td>{E(p["title"])}</td><td>{E(p["key"])}{" (low)" if p["low_confidence"] else ""}</td><td>{E(p["bpm_felt"])}</td><td>{p["brightness_hz"]:,}</td></tr>' for p in s["previews"])
            table = f'<table class="table"><caption class="label" style="text-align:left">Per-preview values</caption><thead><tr><th scope="col">Track</th><th scope="col">Key</th><th scope="col">Felt BPM</th><th scope="col">Brightness (Hz)</th></tr></thead><tbody>{rows}</tbody></table>'
        return (f'<section class="section section--keep" id="{self.id("sound")}"><div class="wrap"><div class="soundpanel"><p class="label">SOUND SUMMARY™</p>'
                f'<p class="soundpanel__line">{E(s["one_liner"])}</p><div class="bandchips">{chips}</div>{table}'
                f'<p class="note">{E(s["method_note"])}. Analysis, not artist-stated.</p></div></div></section>')

    def press(self):
        q = [p for p in self.st["intake"].get("press") or [] if p.get("quote") and p.get("outlet")]
        if not q:
            return "<!-- PRESS QUOTES: add when available -->"
        items = "".join(f'<blockquote class="quote"><p class="quote__text">“{E(p["quote"])}”</p><cite class="quote__by label"><a href="{E(p["url"])}">{E(p["outlet"])}</a>{(" · " + E(fmt_date(p["date"]))) if p.get("date") else ""}</cite></blockquote>' for p in q[:4])
        return f'<section class="section section--keep" id="{self.id("press")}"><div class="wrap"><p class="label label--accent">Press</p><div class="quotes">{items}</div></div></section>'

    def listen(self):
        t = self.st["links"]
        if not t:
            return ""
        tiles = "".join(f'<a class="tile" href="{E(x["url"])}"><span class="tile__name">{E(x["label"])}</span><span class="tile__handle">{E(x["handle"])}</span><span class="tile__stat">{E(x["stat"])}</span></a>' for x in t)
        return f'<section class="section section--alt section--keep" id="{self.id("listen")}"><div class="wrap"><p class="label label--accent">Listen &amp; follow</p><div class="tiles">{tiles}</div></div></section>'

    def audience(self):
        if not self.m["audience"]:
            return ""
        e = self.st["engagement"]
        if e["score"] is None or e["tier"] == "emerging" or not e.get("sentence"):
            return "<!-- AUDIENCE: not printed (" + E(e["tier_label"]) + ") -->"
        circ = 2 * 3.14159 * 60
        dash = f"{circ * e['score'] / 100:.1f} {circ:.1f}"
        ring = (f'<svg class="ring" viewBox="0 0 140 140" role="img" aria-label="Engagement Score {e["score"]} of 100">'
                f'<circle class="ring__track" cx="70" cy="70" r="60"/><circle class="ring__value" cx="70" cy="70" r="60" stroke-dasharray="{dash}"/>'
                f'<text class="ring__num" x="70" y="70">{e["score"]}</text></svg>')
        return (f'<section class="section section--keep" id="{self.id("audience")}"><div class="wrap"><div class="scorecard">{ring}<div>'
                f'<p class="label scorecard__tier">{E(e["tier_label"])}</p><p class="scorecard__sentence">{E(e["sentence"])}</p>'
                f'<p class="note">{E(e.get("strongest") or "")} Engagement Score ({E(e["config_version"])}), 0-100.</p></div></div></div></section>')

    def live(self):
        if not self.m["live_rider"]:
            return ""
        a = self.st["addons"]
        lv = a.get("live") or {}
        facts = []
        sl = next((v for k, v in a.get("rider_rows") or [] if k == "Set lengths"), None)
        if sl:
            facts.append(("Set lengths", sl))
        if lv.get("shows_12mo"):
            facts.append(("Shows, last 12 months", str(lv["shows_12mo"])))
        if lv.get("largest_crowd"):
            c = lv["largest_crowd"]
            facts.append(("Largest crowd", f"{c.get('number'):,} · {c.get('event')}" if isinstance(c, dict) else str(c)))
        if lv.get("available_regions"):
            facts.append(("Available", str(lv["available_regions"])))
        venues = lv.get("notable_venues") or []
        vn = [str(v.get("venue") or "").lower() for v in venues]
        hl = [h for h in self.st["intake"].get("highlights") or [] if not any(x and x in str(h.get("what", "")).lower() for x in vn)]
        if not (facts or venues or hl or a.get("live_video_url")):
            return "<!-- LIVE: hidden (no performance answers) -->"
        grid = "".join(f'<div class="fact"><span class="label">{E(k)}</span><span class="fact__value">{E(v)}</span></div>' for k, v in facts)
        rows = "".join(f'<li class="list__row"><span>{E(v.get("venue"))}, {E(v.get("city"))}</span><span>{E(fmt_date(v.get("date")))}</span></li>' for v in venues[:5])
        rows += "".join(f'<li class="list__row"><span>{E(h["what"])}' + (f' · {E(h["where"])}' if h.get("where") else "") + f'</span><span>{E(fmt_date(h["date"]))}</span></li>' for h in hl[:3])
        vid = f'<p class="note"><a class="card__link" href="{E(a["live_video_url"])}">Watch live video →</a></p>' if a.get("live_video_url") else ""
        return (f'<section class="section section--alt section--keep" id="{self.id("live")}"><div class="wrap"><p class="label label--accent">Live</p>'
                f'<div class="facts">{grid}</div>' + (f'<ul class="list sub">{rows}</ul>' if rows else "") + f"{vid}</div></section>")

    def rider(self):
        if not self.m["live_rider"]:
            return ""
        a = self.st["addons"]
        rr = a.get("rider_rows") or []
        if not rr:
            return ""
        grid = "".join(f'<div class="fact"><span class="label">{E(k)}</span><span class="fact__value">{E(v)}</span></div>' for k, v in rr)
        dl = []
        for k, lab in (("stage_plot", "Stage plot"), ("input_list", "Input list")):
            f = (a.get("rider_files") or {}).get(k)
            if f and str(f.get("src", "")).startswith("https://"):
                dl.append(f'<a href="{E(f["src"])}">{lab} (download) →</a>')
            elif f:
                dl.append(f"{lab}: available on request")
        dlh = f'<div class="download"><span class="label">Technical rider files</span><span>{" · ".join(dl)}</span></div>' if dl else ""
        return f'<section class="section section--keep" id="{self.id("rider")}"><div class="wrap"><p class="label label--accent">Technical rider</p><div class="facts">{grid}</div>{dlh}</div></section>'

    def terms(self):
        if self.m["fees"] != "fees":
            return ""
        a = self.st["addons"]
        lines = list(a.get("fee_lines") or [])
        if a.get("hospitality"):
            lines.append("Hospitality: " + ", ".join(map(str, a["hospitality"])) + (f" · Guest list: {a['guests']}" if a.get("guests") else ""))
        if not lines:
            return ""
        return f'<section class="section section--alt section--keep" id="{self.id("terms")}"><div class="wrap"><p class="label label--accent">Booking terms</p><ul class="terms">' + "".join(f"<li>{E(x)}</li>" for x in lines) + "</ul></div></section>"

    def services(self):
        if not self.m["credits_services"]:
            return ""
        a = self.st["addons"]
        lines = list(a.get("services") or [])
        if self.m["fees"] == "rates":
            lines += a.get("rate_lines") or []
        if not lines:
            return ""
        return f'<section class="section section--keep" id="{self.id("services")}"><div class="wrap"><p class="label label--accent">Credits &amp; services</p><ul class="terms">' + "".join(f"<li>{E(x)}</li>" for x in lines) + "</ul></div></section>"

    def booking(self):
        it = self.st["intake"]
        email = it.get("contact_email") or ""
        title = {"booking": f"Book {self.name}", "media": f"Interview {self.name}", "brand": f"Work with {self.name}", "general": f"Contact {self.name}"}[self.v]
        what = {"booking": "the date, city, venue capacity and budget", "media": "the outlet, angle and deadline", "brand": "the brand, the idea and the budget", "general": "what you have in mind"}[self.v]
        btn = f'<a class="btn btn--primary" href="mailto:{E(email)}?subject={quote(title + " — inquiry")}">Email {E(self.name)}</a>' if email else ""
        team = " · ".join(f'{E(t.get("role"))}: {E(t.get("name"))}' + (f' (<a href="mailto:{E(t["email"])}">{E(t["email"])}</a>)' if t.get("email") else "") for t in it.get("team") or [] if t.get("name"))
        return (f'<section class="section booking section--keep" id="{self.id("book")}"><div class="wrap"><p class="label">Booking &amp; contact</p>'
                f'<p class="booking__title">{E(title)}</p><p class="booking__text">Email {E(email)} with {what}.</p>{btn}'
                + (f'<p class="booking__team">{team}</p>' if team else "") + "</div></section>")

    def render(self):
        order = ["nav", "hero", "stats", "about"] + (["press"] if self.m["press_first"] else []) + ["music", "sound"] \
            + ([] if self.m["press_first"] else ["press"]) + ["listen", "audience", "live", "rider", "terms", "services", "booking"]
        body = "\n".join(x for x in (getattr(self, s)() for s in order) if x)
        cls = "view" + (" view--default" if self.v == "general" or self.standalone else "")
        return f'<article class="{cls}" id="view-{self.v}" data-view="{self.v}" aria-label="{E(cfg()["view_labels"][self.v])} view">\n{body}\n</article>'


def logo_data_uri() -> str:
    p = ROOT / "assets" / "brand" / "artispreneur_logo_96.png"
    return "data:image/png;base64," + base64.b64encode(p.read_bytes()).decode() if p.exists() else ""


def render_html(st: dict, base: Path, views: list[str] | None = None, fit: int = 0) -> str:
    th = theme(st.get("theme") or cfg()["render"]["default_theme"])
    want = [v for v in cfg()["views"] if v in (st["intake"].get("views") or cfg()["views"])]
    views = views or want
    standalone = len(views) == 1
    if not standalone and "general" not in views:
        views = views  # first requested view becomes default below
    blocks = [View(st, v, base, standalone).render() for v in views]
    if not standalone and "general" not in views:
        blocks[0] = blocks[0].replace('class="view"', 'class="view view--default"', 1)
    viewbar = ""
    if not standalone:
        links = "".join(f'<a class="viewbar__link" href="#view-{v}">{E(cfg()["view_labels"][v])}</a>' for v in views)
        viewbar = f'<div class="viewbar" role="navigation" aria-label="Audience views"><div class="wrap"><span class="label">View for</span>{links}</div></div>'
    name = st["intake"]["artist_name"]
    it = st["intake"]
    desc = f"Electronic press kit for {name}" + (f", {' / '.join(it.get('genres') or [])}" if it.get("genres") else "") + (f", {it['city']}" if it.get("city") else "") + ": music, facts and booking contact."
    logo = logo_data_uri()
    footer = (f'<footer class="footer"><div class="wrap"><span>© {E(st.get("year") or "")} {E(name)}</span>'
              f'<span class="footer__brand">' + (f'<img class="footer__logo" src="{logo}" alt="Artispreneur logo">' if logo else "")
              + f'{E(cfg()["render"]["footer"])}</span></div></footer>')
    draft = ""
    if st.get("status") in ("needs_input", "needs_review") or st.get("gates", {}).get("G7") == "fail":
        draft = '<div class="draft" role="note">Preview · not ready to send</div>'
    fill = {
        "FIT": {0: "", 1: " fit-1", 2: " fit-1 fit-2"}[fit],
        "LANG": E(st.get("lang", "en")), "TITLE": E(f"{name} — Electronic Press Kit" + ("" if not standalone else f" ({cfg()['view_labels'][views[0]]})")),
        "META_DESCRIPTION": E(desc[:300]), "THEME": E(th["name"]), "THEME_CSS": th["css"],
        "FONTS_LINK": f'<link rel="stylesheet" href="{E(th["fonts_href"])}">' if th.get("fonts_href") else "",
        "DRAFT_BLOCK": draft, "VIEWBAR_BLOCK": viewbar, "VIEWS_BLOCK": "\n".join(blocks), "FOOTER_BLOCK": footer,
    }
    html = TEMPLATE.read_text(encoding="utf-8")
    html = "<!DOCTYPE html>\n" + html.split("-->", 1)[1].lstrip() if html.startswith("<!DOCTYPE html>\n<!--") else html
    for k, v in fill.items():
        html = html.replace("{{" + k + "}}", v)
    return html


def pdf_pages(path: Path) -> int:
    try:
        from pypdf import PdfReader
        return len(PdfReader(str(path)).pages)
    except Exception:
        return len(re.findall(rb"/Type\s*/Page[^s]", path.read_bytes()))


def print_pdf(html_path: Path, pdf_path: Path):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page()
        pg.route("**/*", lambda r: r.abort() if r.request.url.startswith("http") else r.continue_())  # PDFs never read the network
        pg.goto(html_path.resolve().as_uri(), wait_until="load")
        pg.emulate_media(media="print")
        pg.pdf(path=str(pdf_path), format="Letter", print_background=True, prefer_css_page_size=True)
        b.close()


def render_all(st: dict, out: Path, base: Path, pdf: bool = True) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    slug = st["slug"]
    html = out / f"{slug}_epk.html"
    html.write_text(render_html(st, base), encoding="utf-8")
    res = {"html": str(html), "pdf": {}, "pages": {}, "view_html": {}}
    for v in cfg()["views"]:
        vh = out / f".{slug}_{v}.html"
        res["view_html"][v] = str(vh)
        for fit in (0, 1, 2):  # deterministic auto-fit: same state -> same fit level -> same PDF
            vh.write_text(render_html(st, base, [v], fit), encoding="utf-8")
            if not pdf:
                break
            p = out / f"{slug}_{v}.pdf"
            try:
                print_pdf(vh, p)
            except Exception as e:
                res["pdf_error"] = f"{type(e).__name__}: {e}"
                break
            res["pdf"][v], res["pages"][v], res.setdefault("fit", {})[v] = str(p), pdf_pages(p), fit
            if res["pages"][v] <= cfg()["render"]["pdf_max_pages_per_view"]:
                break
    return res


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    a = sys.argv
    base = Path(a[a.index("--base") + 1]) if "--base" in a else Path(a[1]).parent
    print(render_all(load(a[1]), Path(a[2]), base, "--no-pdf" not in a))
