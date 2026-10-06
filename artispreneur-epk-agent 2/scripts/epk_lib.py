"""Shared helpers for the Artispreneur EPK Agent scripts. Standard library only.

Nothing here calls the network or a model. Same input -> same output.
"""
from __future__ import annotations

import base64
import html
import json
import mimetypes
import re
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE = ROOT / "assets" / "template" / "epk-template.html"
THEMES = ROOT / "assets" / "themes"


def themes() -> list[str]:
    return sorted(p.stem for p in THEMES.glob("*.json"))


def theme(name: str) -> dict:
    """Theme = tokens (+ optional look-only overrides). Structure lives in base.css and the renderer, never in a theme."""
    p = THEMES / f"{name}.json"
    if not p.exists():
        p = THEMES / "noir.json"
    t = json.loads(p.read_text(encoding="utf-8"))
    t["css"] = (THEMES / f"{t['name']}.css").read_text(encoding="utf-8") + "\n" + (THEMES / "base.css").read_text(encoding="utf-8")
    return t


FILLER = ["passionate", "talented", "amazing", "unique journey", "delve", "tapestry", "game-changing",
          "game changing", "world-class", "world class", "rising star", "legendary", "groundbreaking",
          "revolutionary", "next big thing", "one of a kind", "taking the world by storm", "literally",
          "award-winning", "best-selling", "guaranteed", "going viral"]

PLACEHOLDER_RE = re.compile(
    r"(\{\{[^}]*\}\}|__[A-Z][A-Z0-9_]+__|\[CONFIRM[^\]]*\]|\[insert[^\]]*\]|lorem ipsum|\bTODO\b|\bTBD\b|"
    r">\s*(undefined|null|None|NaN)\s*<)", re.I)
PLACEHOLDER_EMAIL_RE = re.compile(r"@(example\.(com|org|net)|test\.com|email\.com|domain\.com)\b|^(test|your|name|booking)@(email|domain)", re.I)
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

E = lambda s: html.escape(str(s if s is not None else ""), quote=True)  # noqa: E731


def load(path: str | Path) -> dict:
    return json.loads(Path(path).read_text(encoding="utf-8"))


def dump(obj, path: str | Path):
    Path(path).write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def slugify(s: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9]+", "-", (s or "artist").lower()).strip("-")
    return s or "artist"






# ---------------------------------------------------------------- color
def _lum(hex_color: str) -> float:
    h = hex_color.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4  # noqa: E731
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def contrast(a: str, b: str) -> float:
    la, lb = sorted([_lum(a), _lum(b)], reverse=True)
    return round((la + 0.05) / (lb + 0.05), 2)


INK = "#0b0b0c"




# ---------------------------------------------------------------- media
def media_src(src: str | None, base: Path) -> str | None:
    """https URL or data URI pass through; a local path is embedded as base64 so the HTML is self-contained."""
    if not src:
        return None
    if src.startswith("data:") or src.startswith("https://"):
        return src
    if src.startswith("http://"):
        return None  # https only
    p = (base / src).resolve() if not Path(src).is_absolute() else Path(src)
    if not p.exists():
        return None
    mime = mimetypes.guess_type(p.name)[0] or "image/jpeg"
    return f"data:{mime};base64," + base64.b64encode(p.read_bytes()).decode()


def safe_url(u: str | None) -> str | None:
    if not u:
        return None
    u = str(u).strip()
    if u.startswith("https://") or u.startswith("mailto:") or u.startswith("#"):
        return u
    return None


def year_of(d) -> str:
    return str(d or "")[:4]


MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def human_date(d) -> str:
    s = str(d or "")
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", s[:10]):
        y, m, dd = s[:10].split("-")
        return f"{MONTHS[int(m) - 1]} {int(dd)}, {y}"
    return s


def words(text: str) -> int:
    return len(re.findall(r"\b[\w'’-]+\b", text or ""))


# ---------------------------------------------------------------- spec v1 helpers
CONFIG_PATH = ROOT / "config" / "epk.v1.json"
_CFG = None


def cfg() -> dict:
    global _CFG
    if _CFG is None:
        _CFG = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    return _CFG


def round_half_up(x: float, nd: int = 0):
    from decimal import Decimal, ROUND_HALF_UP
    q = Decimal(1).scaleb(-nd)
    v = Decimal(str(x)).quantize(q, rounding=ROUND_HALF_UP)
    return int(v) if nd == 0 else float(v)


def fmt_int(n) -> str:
    return f"{int(n):,}"


def fmt_date(d) -> str:
    """Spec format: 'Mar 30, 2024'."""
    return human_date(d)


def mmss(sec) -> str:
    sec = int(round_half_up(sec or 0))
    return f"{sec // 60}:{sec % 60:02d}"


def norm_title(t: str) -> str:
    """lowercase, no punctuation, no 'feat.' part (spec 3A)."""
    s = (t or "").lower()
    s = re.sub(r"[\(\[]\s*(feat\.?|ft\.?|featuring)[^\)\]]*[\)\]]", "", s)
    s = re.sub(r"\s(feat\.?|ft\.?|featuring)\s.*$", "", s)
    return re.sub(r"[^a-z0-9]", "", s)


def sha256_json(obj) -> str:
    import hashlib
    return hashlib.sha256(json.dumps(obj, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def sentences(text: str) -> list[str]:
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z\"“(])", (text or "").strip())
    return [p.strip() for p in parts if p.strip()]
