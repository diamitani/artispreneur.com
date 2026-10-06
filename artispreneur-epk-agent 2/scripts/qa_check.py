#!/usr/bin/env python3
"""Gate G7 (render) + content checks for a built kit. Produces candidate findings for Jev adjudication.

Usage:  python scripts/qa_check.py <out_dir> <state.json> [--inspect] [--check-links]

G7 (spec): the 7 files exist and are non-empty · no hex colour outside the theme tokens · contrast AA ·
390 px no horizontal scroll (every view) · PDF <= 4 Letter pages per view · links return 200 (only with --check-links).
Content: placeholders, banned/filler words, zero numbers, alt text, https-only links, head/a11y basics, motion/print CSS,
private data (fees, split note, phone), secrets, counts in kit == counts in state, printed score == state score, footer.
--inspect writes PNGs of every PDF page and a 390 px screenshot of every view to <out_dir>/inspect/ — LOOK at them.
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path

from epk_lib import PLACEHOLDER_RE, cfg, contrast, fmt_int, load, theme

VERBS = ("listen", "book", "email", "watch", "request", "work", "view", "contact", "download", "stream", "hear", "read")


class Doc(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.text, self.imgs, self.links, self.btns, self.stats = [], [], [], [], []
        self.lang, self.meta, self._skip, self._cap = None, {}, 0, None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang")
        if tag in ("style", "script"):
            self._skip += 1
        if tag == "meta" and (a.get("name") or a.get("property")):
            self.meta[a.get("name") or a.get("property")] = a.get("content", "")
        if tag == "img":
            self.imgs.append(a)
        if tag == "a":
            self.links.append(a.get("href", ""))
            if "btn" in (a.get("class") or ""):
                self._cap = ("btn", [])
        if tag == "b" and "stat__value" in (a.get("class") or ""):
            self._cap = ("stat", [], a.get("data-fact"))

    def handle_endtag(self, tag):
        if tag in ("style", "script"):
            self._skip -= 1
        if self._cap and ((tag == "a" and self._cap[0] == "btn") or (tag == "b" and self._cap[0] == "stat")):
            if self._cap[0] == "btn":
                self.btns.append("".join(self._cap[1]).strip())
            else:
                self.stats.append(("".join(self._cap[1]).strip(), self._cap[2]))
            self._cap = None

    def handle_data(self, d):
        if not self._skip:
            self.text.append(d)
            if self._cap:
                self._cap[1].append(d)


def F(gate, check, msg, owner, evidence="", where=""):
    return {"gate": gate, "check": check, "message": msg, "owner": owner, "evidence": str(evidence)[:200], "where": where}


def run(out: Path, st: dict, inspect: bool = False, check_links: bool = False) -> dict:
    slug = st["slug"]
    findings, checked, not_checked, shots = [], [], [], []
    files = {"html": out / f"{slug}_epk.html", "brief": out / f"{slug}_brief.md", "csv": out / f"{slug}_discography.csv",
             **{f"pdf.{v}": out / f"{slug}_{v}.pdf" for v in cfg()["views"]}}
    checked.append("G7 seven files")
    for k, p in files.items():
        if not p.exists() or p.stat().st_size == 0:
            findings.append(F("G7", "missing_file", f"Required file missing or empty: {k}", "render", p.name))
    html_p = files["html"]
    if not html_p.exists():
        return {"checked": checked, "not_checked": not_checked, "findings": findings, "inspect_images": shots}
    raw = html_p.read_text(encoding="utf-8")
    nc = re.sub(r"<!--.*?-->", "", raw, flags=re.S)
    doc = Doc(); doc.feed(nc)
    text = re.sub(r"\s+", " ", " ".join(doc.text))
    th = theme(st.get("theme") or "artispreneur")

    checked.append("G7 hex colours within theme tokens")
    pal = {c.lower() for c in th.get("palette", [])}
    for h in sorted(set(x.lower() for x in re.findall(r"#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b", re.sub(r'(src|href)="[^"]*"', "", nc)))):
        if h not in pal:
            findings.append(F("G7", "hex_outside_tokens", f"Colour {h} is not a theme token", "design", h))
    checked.append("G7 contrast AA")
    for fg, bg, need, label in th.get("contrast_pairs", []):
        c = contrast(fg, bg)
        if c < need:
            findings.append(F("G7", "low_contrast", f"{label}: {c}:1 (needs {need}:1)", "design", f"{fg} on {bg}"))

    checked.append("content: placeholders")
    for m in PLACEHOLDER_RE.finditer(nc):
        findings.append(F("G2", "placeholder", "Placeholder text left in the kit", "render", m.group(0)))
    checked.append("content: banned words")
    low = text.lower()
    for b in cfg()["bio"]["banned"]:
        if re.search(r"\b" + re.escape(b) + r"\b", low) and not any(b in (r["title"] or "").lower() for r in st["catalog"]["releases"]):
            findings.append(F("G3", "filler_word", f"Banned term '{b}' in the kit", "copy", b))
    checked.append("content: zero numbers")
    for m in re.finditer(r"\b0\s+(followers|listeners|monthly listeners|subscribers|streams|plays|views)\b", text, re.I):
        findings.append(F("G5", "zero_number", "Zero-audience number shown", "data", m.group(0)))
    checked.append("content: alt text, https links")
    for im in doc.imgs:
        if not (im.get("alt") or "").strip():
            findings.append(F("G7", "missing_alt", "Image without alt text", "design", (im.get("src") or "")[:50]))
        s = im.get("src") or ""
        if not (s.startswith("data:") or s.startswith("https://")):
            findings.append(F("G7", "insecure_image", "Image not https or embedded", "render", s[:60]))
    for hlink in doc.links:
        if not (hlink.startswith("https://") or hlink.startswith("mailto:") or hlink.startswith("#")):
            findings.append(F("G1", "unsafe_link", "Link is not https, mailto or in-page", "data", hlink))
    if "<script" in nc.lower() or re.search(r"javascript:|\son\w+\s*=", nc, re.I):
        findings.append(F("G7", "unescaped_markup", "Script or inline handler in the kit (kit is CSS-only)", "render"))
    checked.append("content: head + a11y basics")
    if not doc.lang:
        findings.append(F("G7", "missing_lang", "<html> has no lang", "render"))
    if not doc.meta.get("description"):
        findings.append(F("G7", "missing_meta", "No meta description", "render"))
    if not doc.meta.get("og:title"):
        findings.append(F("G7", "missing_og", "No og:title", "render"))
    if 'class="skip"' not in raw:
        findings.append(F("G7", "missing_skip", "No skip link", "render"))
    if "prefers-reduced-motion" not in raw:
        findings.append(F("G7", "no_reduced_motion", "No reduced-motion rules", "design"))
    if "@media print" not in raw:
        findings.append(F("G7", "no_print_css", "No print stylesheet", "design"))
    if cfg()["render"]["footer"] not in text:
        findings.append(F("G7", "footer_missing", "Footer must read: " + cfg()["render"]["footer"], "render"))
    for b in doc.btns:
        if b and not b.lower().startswith(VERBS):
            findings.append(F("G3", "weak_cta", "Button does not start with a verb", "copy", b))

    checked.append("content: private data stays private")
    priv = st.get("private") or {}
    fees, rates = priv.get("fees") or {}, priv.get("rates") or {}
    public_lines = [l for l in (st["addons"].get("fee_lines") or []) + (st["addons"].get("rate_lines") or [])]
    ptext = text
    for l in public_lines:  # amounts the artist opted to show are allowed; check what remains
        ptext = ptext.replace(l, " ")
    text_priv = ptext
    if fees and not fees.get("show_fees"):
        for n in [x for x in (fees.get("local") or []) + (fees.get("travel") or []) if x]:
            if f"${fmt_int(n)}" in text_priv:
                findings.append(F("G6", "private_data", "Fee shown although show_fees is false", "data", "[fee]"))
    if rates and not rates.get("show_rates"):
        for k in ("lease", "exclusive", "day"):
            if rates.get(k) and f"${fmt_int(rates[k])}" in text_priv:
                findings.append(F("G6", "private_data", "Rate shown although show_rates is false", "data", "[rate]"))
    if priv.get("split_note") and priv["split_note"][:20] in text:
        findings.append(F("G6", "private_data", "Writing split terms appear in the kit (brief only)", "data", "[split]"))
    for k in ("phone", "dob"):
        v = str((st["intake"].get(k) or "")).strip()
        if v and v in raw:
            findings.append(F("G1", "private_data", f"Private {k} in the kit", "data", "[redacted]"))
    if re.search(r"\b(sk-[A-Za-z0-9]{20,}|sk_live_[A-Za-z0-9]{10,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}|service_role|AKIA[0-9A-Z]{16})", nc):
        findings.append(F("G7", "secret", "Something like a secret key is in the kit", "render", "[redacted]"))

    checked.append("G4 counts in kit == state")
    facts = {f["id"]: f for f in st["facts"]}
    for val, fid in doc.stats:
        f = facts.get(fid)
        fv = str(f["value"])[:4] if f and f["key"] == "first_release_date" else (str(f["value"]) if f else None)
        if fv is None or val != fv:
            findings.append(F("G4", "unsourced_number", "Stat in the kit does not equal its fact in state", "data", f"{val} vs {fv} ({fid})"))
    checked.append("G5 printed score == state score")
    for m in re.finditer(r'aria-label="Engagement Score (\d+) of 100"', raw):
        if int(m.group(1)) != st["engagement"]["score"]:
            findings.append(F("G5", "unsourced_number", "Printed Engagement Score differs from state", "data", m.group(1)))

    checked.append("G1 contact")
    if not st["intake"].get("email_confirmed"):
        findings.append(F("G1", "email_unconfirmed", "Booking email not confirmed (required before publish)", "artist", st["intake"].get("contact_email")))

    # browser checks: 390 px per view + screenshots
    vh = {v: out / f".{slug}_{v}.html" for v in cfg()["views"]}
    try:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            b = p.chromium.launch()
            for v, path in vh.items():
                if not path.exists():
                    continue
                pg = b.new_page(viewport={"width": cfg()["render"]["mobile_width"], "height": 844})
                pg.route("**/*", lambda r: r.abort() if r.request.url.startswith("http") else r.continue_())
                pg.goto(path.resolve().as_uri(), wait_until="load")
                sw = pg.evaluate("document.documentElement.scrollWidth")
                if sw > cfg()["render"]["mobile_width"] + 1:
                    findings.append(F("G7", "horizontal_scroll", f"{v} view scrolls sideways at 390 px (width {sw})", "design", v))
                if inspect:
                    (out / "inspect").mkdir(exist_ok=True)
                    s = out / "inspect" / f"mobile-{v}.png"
                    pg.screenshot(path=str(s), full_page=True)
                    shots.append(str(s))
                pg.close()
            b.close()
        checked.append("G7 390 px, all views")
    except Exception as e:
        not_checked.append(f"G7 390 px (no browser: {type(e).__name__})")

    from render import pdf_pages
    checked.append("G7 PDF pages per view")
    for v in cfg()["views"]:
        p = files[f"pdf.{v}"]
        if p.exists():
            n = pdf_pages(p)
            if n > cfg()["render"]["pdf_max_pages_per_view"]:
                findings.append(F("G7", "pdf_too_long", f"{v} PDF has {n} pages (max {cfg()['render']['pdf_max_pages_per_view']})", "render", v))
            if inspect:
                d = out / "inspect"
                d.mkdir(exist_ok=True)
                for old in d.glob(f"pdf-{v}-*.png"):
                    old.unlink()
                try:
                    subprocess.run(["pdftoppm", "-png", "-r", "50", str(p), str(d / f"pdf-{v}")], check=True, capture_output=True)
                    shots += sorted(str(x) for x in d.glob(f"pdf-{v}-*.png"))
                except Exception:
                    not_checked.append("PDF page images (pdftoppm missing)")

    if check_links:
        import urllib.request
        checked.append("G7 links return 200")
        for u in sorted({h for h in doc.links if h.startswith("https://")}):
            try:
                req = urllib.request.Request(u, method="HEAD", headers={"User-Agent": "Artispreneur-EPK-QA/1.0"})
                code = urllib.request.urlopen(req, timeout=15).status
            except Exception as e:
                code = getattr(e, "code", 0)
            if code != 200:
                findings.append(F("G7", "unsafe_link", f"Link did not return 200 ({code})", "data", u))
    else:
        not_checked.append("G7 links return 200 (run with --check-links where the network allows)")
    return {"checked": checked, "not_checked": not_checked, "findings": findings, "inspect_images": shots,
            "reminder": "Open every inspect image before delivery. Passing checks is not the same as looking."}


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    res = run(Path(sys.argv[1]), load(sys.argv[2]), "--inspect" in sys.argv, "--check-links" in sys.argv)
    print(json.dumps(res, indent=2))
    sys.exit(1 if res["findings"] else 0)
