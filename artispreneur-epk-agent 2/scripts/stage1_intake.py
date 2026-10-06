"""Stage 1: artist intake (identity, links, files, type) + Gate G1. Spec §Stage 1. Pure functions."""
from __future__ import annotations

import ipaddress
import re
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from epk_lib import EMAIL_RE, PLACEHOLDER_EMAIL_RE, cfg, words

TRACKING = ("utm_", "si", "fbclid", "igshid", "feature", "ref")
PLATFORM_LABEL = {"spotify": "Spotify", "apple": "Apple Music", "youtube": "YouTube", "soundcloud": "SoundCloud",
                  "instagram": "Instagram", "tiktok": "TikTok", "bandcamp": "Bandcamp", "website": "Website"}


def item(code, message, blocking=False, field=None):
    return {"code": code, "message": message, "blocking": blocking, **({"field": field} if field else {})}


def private_host(host: str) -> bool:
    h = (host or "").lower().split(":")[0]
    if h == "localhost" or h.endswith(".local") or h.endswith(".internal"):
        return True
    try:
        ip = ipaddress.ip_address(h)
        return ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved
    except ValueError:
        return False


def clean_url(url: str) -> str:
    p = urlparse(url.strip())
    q = [(k, v) for k, v in parse_qsl(p.query) if not k.lower().startswith(TRACKING)]
    return urlunparse((p.scheme, (p.hostname or "").lower(), p.path.rstrip("/") or "/", "", urlencode(q), ""))


def check_link(platform: str, url: str, link_checks: dict) -> tuple[bool, str | None, str]:
    """Returns (ok, reason, cleaned_url). Spec: https, accepted host, not private, resolves (HTTP 200) when checked."""
    if not url:
        return False, "empty", ""
    p = urlparse(url.strip())
    if p.scheme != "https":
        return False, "not https", url
    if private_host(p.hostname or ""):
        return False, "private host", url
    c = clean_url(url)
    hosts = cfg()["intake"]["link_hosts"].get(platform)
    host = (p.hostname or "").lower()
    if hosts and host not in hosts and not any(host.endswith("." + h) for h in hosts):
        return False, f"host {host} not accepted for {PLATFORM_LABEL.get(platform, platform)}", c
    if platform == "spotify" and "/artist/" not in p.path:
        return False, "Spotify link must be an artist page (open.spotify.com/artist/…)", c
    if platform == "apple" and "/artist/" not in p.path:
        return False, "Apple Music link must be an artist page (music.apple.com/…/artist/…)", c
    status = link_checks.get(url) or link_checks.get(c)
    if status is not None and int(status) != 200:
        return False, f"did not resolve (HTTP {status})", c
    return True, None, c


def handle_for(platform: str, url: str, given: str | None, aliases: list[str]) -> str:
    if given:
        return given
    p = urlparse(url)
    seg = [s for s in p.path.split("/") if s]
    if platform in ("instagram", "tiktok", "soundcloud") and seg:
        return "@" + seg[0].lstrip("@")
    if platform == "youtube" and seg:
        return seg[0] if seg[0].startswith("@") else "YouTube channel"
    if platform == "apple" and "artist" in seg:
        i = seg.index("artist")
        if i + 1 < len(seg):
            name = seg[i + 1].replace("-", " ")
            for a in aliases:
                if re.sub(r"\W", "", a.lower()) == re.sub(r"\W", "", name.lower()):
                    return a
            return name.title()
    if platform == "bandcamp":
        return (p.hostname or "").split(".")[0]
    return (p.hostname or "").removeprefix("www.")


def normalize_types(raw) -> list[str]:
    al = cfg()["addons"]["type_aliases"]
    out = []
    for t in (raw if isinstance(raw, list) else [raw] if raw else []):
        k = str(t).strip().lower().replace("-", "_")
        hit = k if k in al else next((key for key, vals in al.items() if str(t).strip().lower() in vals), None)
        if hit and hit not in out:
            out.append(hit)
    return out[:2]  # spec: an artist can add a second type


def file_check(key: str, f, base: Path | None) -> tuple[dict | None, list[dict]]:
    """Validate one intake file. f = {path|url, alt, width?, height?}. Returns (normalized, open_items)."""
    rules = cfg()["intake"]["files"].get(key, {})
    if not f:
        return None, []
    if isinstance(f, str):
        f = {"path": f}
    src = f.get("url") or f.get("path") or ""
    items = []
    if src.startswith("http://"):
        return None, [item("file_not_https", f"{key}: file link must be https", False, key)]
    ext = Path(urlparse(src).path).suffix.lower().lstrip(".")
    if src.startswith("data:"):
        ext = src[5:src.find(";")].split("/")[-1].replace("jpeg", "jpg")
    fmts = rules.get("formats")
    if fmts and ext and ext not in fmts and not (ext == "jpg" and "jpeg" in fmts):
        return None, [item("file_format", f"{key}: .{ext} not accepted ({', '.join(fmts)})", False, key)]
    w, h = f.get("width"), f.get("height")
    if (w is None or h is None) and base is not None and not src.startswith(("https://", "data:")):
        try:
            from PIL import Image
            with Image.open((base / src) if not Path(src).is_absolute() else Path(src)) as im:
                w, h = im.size
        except Exception:
            pass
    mn = rules.get("min_px")
    if mn and w and h and (w < mn[0] or (mn[1] and h < mn[1])):
        items.append(item("file_below_min", f"{key}: {w}×{h}px is below the {mn[0]}×{mn[1]}px minimum; it is used but may look soft. Send a larger file.", False, key))
    elif mn and not (w and h):
        items.append(item("file_size_unchecked", f"{key}: image size could not be checked", False, key))
    return {**f, "src": src, "ext": ext, "width": w, "height": h}, items


def stage1(sub: dict, base: Path | None = None) -> dict:
    C = cfg()["intake"]
    it = dict(sub.get("intake") or {})
    snap = sub.get("snapshot") or {}
    checks = snap.get("link_checks") or {}
    oi, missing = [], []

    name = (it.get("artist_name") or "").strip()
    if not (C["artist_name"][0] <= len(name) <= C["artist_name"][1]):
        missing.append("artist_name")
    types = normalize_types(it.get("artist_type"))
    if not types:
        missing.append("artist_type")
    genres = [g for g in (it.get("genres") or []) if str(g).strip()][:3]
    if not (C["genres"][0] <= len(genres) <= C["genres"][1]):
        missing.append("genres")
    if not (it.get("city") or "").strip():
        missing.append("city")
    email = (it.get("contact_email") or "").strip()
    if not EMAIL_RE.match(email) or PLACEHOLDER_EMAIL_RE.search(email):
        missing.append("contact_email")
    stmt_w = words(it.get("artist_statement") or "")
    if not (C["artist_statement_words"][0] <= stmt_w <= C["artist_statement_words"][1]):
        missing.append("artist_statement")
        oi.append(item("artist_statement", f"Artist statement: {stmt_w} words (needs {C['artist_statement_words'][0]}-{C['artist_statement_words'][1]}, in the artist's own words).", True, "artist_statement"))
    facts = [f.strip() for f in (it.get("stated_facts") or []) if f and f.strip()]
    bad_len = [f for f in facts if not (C["stated_fact_words"][0] <= words(f) <= C["stated_fact_words"][1])]
    if len(facts) != C["stated_facts"] or bad_len:
        missing.append("stated_facts")
        oi.append(item("stated_facts", f"Three facts only you know: {len(facts)} of {C['stated_facts']} given"
                       + (f"; {len(bad_len)} outside 5-40 words" if bad_len else "") + ".", True, "stated_facts"))
    views = [v for v in (it.get("views") or C.get("views", [])) if v in cfg()["views"]] or list(cfg()["views"])

    # links
    aliases = [name] + [a for a in (it.get("aliases") or [])][: C["aliases_max"]]
    links_in = it.get("links") or {}
    links, rejected = [], []
    for plat in ("spotify", "apple", "youtube", "soundcloud", "instagram", "tiktok"):
        vals = links_in.get(plat)
        for v in (vals if isinstance(vals, list) else [vals] if vals else []):
            url = v.get("url") if isinstance(v, dict) else v
            ok, why, c = check_link(plat, url, checks)
            if ok:
                links.append({"platform": plat, "label": PLATFORM_LABEL[plat], "url": c,
                              "handle": handle_for(plat, c, v.get("handle") if isinstance(v, dict) else None, aliases),
                              "resolved": (checks.get(url) or checks.get(c)) == 200})
            else:
                rejected.append({"platform": plat, "url": url, "reason": why})
    for v in links_in.get("other") or []:
        url = v.get("url") if isinstance(v, dict) else v
        ok, why, c = check_link("other", url, checks)
        if ok:
            host = urlparse(c).hostname or ""
            plat = "bandcamp" if host.endswith("bandcamp.com") else "website"
            links.append({"platform": plat, "label": (v.get("label") if isinstance(v, dict) else None) or PLATFORM_LABEL.get(plat, host),
                          "url": c, "handle": handle_for(plat, c, v.get("handle") if isinstance(v, dict) else None, aliases),
                          "resolved": (checks.get(url) or checks.get(c)) == 200})
        else:
            rejected.append({"platform": "other", "url": url, "reason": why})
    seen, uniq = set(), []
    for l in links:
        if l["url"] not in seen:
            seen.add(l["url"]); uniq.append(l)
    links = uniq
    for r in rejected:
        oi.append(item("link_rejected", f"{PLATFORM_LABEL.get(r['platform'], 'Link')} link not used ({r['reason']}): {r['url']}", False, f"links.{r['platform']}"))
    streaming = [l for l in links if l["platform"] in ("spotify", "apple")]
    if not streaming:
        missing.append("links.spotify|links.apple")
        oi.append(item("no_streaming_link", "At least one Spotify or Apple Music artist link must resolve.", True, "links"))
    unchecked = [l["url"] for l in links if not l["resolved"]]

    # files
    files, file_items = {}, []
    fin = it.get("files") or {}
    for key in ("photo_landscape", "photo_portrait", "logo", "stage_plot", "input_list"):
        f, its = file_check(key, fin.get(key), base)
        files[key] = f
        file_items += its
    covers = []
    for c in fin.get("cover_art") or []:
        f, its = file_check("cover_art", c, base)
        if f:
            covers.append(f)
        file_items += its
    files["cover_art"] = covers
    oi += file_items
    if not files.get("photo_landscape"):
        oi.append(item("no_photo", "Add a press photo (landscape, 2400×1350px or larger). Until then the hero is typographic.", False, "files.photo_landscape"))

    # press + highlights
    press, highlights = [], []
    for p in it.get("press") or []:
        q = (p.get("quote") or "").strip()
        if not (p.get("url") or "").startswith("https://"):
            oi.append(item("press_no_source", f"Press item from {p.get('outlet') or 'unknown outlet'} has no https source URL; left out.", False, "press"))
            continue
        if q and words(q) > C["press_quote_max_words"]:
            oi.append(item("press_quote_long", f"Quote from {p.get('outlet')} is over {C['press_quote_max_words']} words; shorten it to the exact words you want shown.", False, "press"))
            continue
        press.append({k: p.get(k) for k in ("url", "quote", "outlet", "date")})
    for h in (it.get("highlights") or [])[: C["highlights_max"]]:
        if not h.get("date"):
            oi.append(item("highlight_no_date", f"Highlight '{h.get('what')}' needs a date; left out.", False, "highlights"))
            continue
        highlights.append(h)

    confirmed = bool(it.get("email_confirmed"))
    if email and "contact_email" not in missing and not confirmed:
        oi.append(item("email_unconfirmed", f"Confirm the booking email ({email}) by clicking the confirmation link. Required before publish.", True, "contact_email"))
    g1_fail = bool(missing) or not confirmed
    for m in missing:
        if m in ("artist_name", "artist_type", "genres", "city", "contact_email"):
            oi.append(item(f"missing_{m}", f"Required: {m.replace('_', ' ')}.", True, m))
    norm = {
        **it, "artist_name": name, "aliases": aliases[1:], "artist_type": types, "genres": genres, "contact_email": email,
        "email_confirmed": confirmed, "views": views, "stated_facts": facts, "press": press, "highlights": highlights,
        "show_legal_name": bool(it.get("show_legal_name", True)),
    }
    return {"intake": norm, "links": links, "files": files, "open_items": oi,
            "gate": {"status": "fail" if g1_fail else "pass", "missing": missing + ([] if confirmed else ["email_confirmed"]),
                     "not_checked": [f"link resolution: {u}" for u in unchecked]}}
