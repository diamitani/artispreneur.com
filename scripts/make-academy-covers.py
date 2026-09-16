#!/usr/bin/env python3
"""Generate branded cover images for the 17 Artispreneur Academy courses.

V2 (2026-09-16, per Patrick):
- Use the ACTUAL Artispreneur red emblem logo (public/artispreneur-logo-knockout.png)
  instead of the hand-drawn gold ring + "A".
- Footer tag "ART MEANS BUSINESS" is bigger, brighter, and guaranteed clear of
  the title block (was tiny/faint and overlapping on multi-line titles).

Style: near-black bg, red/gold emblem, gold ARTISPRENEUR ACADEMY eyebrow,
serif course title. 1280x720 JPEGs into public/covers/academy/<slug>.jpg
"""
import json, os, textwrap
from PIL import Image, ImageDraw, ImageFont

W, H = 1280, 720
BG = (20, 20, 20)
GOLD = (201, 162, 39)
GOLD_DIM = (150, 118, 28)
GOLD_BRIGHT = (232, 190, 80)
WHITE = (245, 242, 235)

SERIF_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
SANS_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

REPO = os.path.expanduser("~/workspace/artispreneur-dot-com")
OUT = os.path.join(REPO, "public/covers/academy")
LOGO = os.path.join(REPO, "public/artispreneur-logo-knockout.png")
os.makedirs(OUT, exist_ok=True)

def tracked_text(draw, xy, text, font, fill, tracking=0, anchor="lt"):
    """Draw text with letter-spacing (tracking in px)."""
    x, y = xy
    widths = [draw.textlength(ch, font=font) for ch in text]
    total = sum(widths) + tracking * (len(text) - 1)
    if anchor in ("mm", "mt", "mb"):
        x -= total / 2
    elif anchor in ("rm", "rt", "rb"):
        x -= total
    for ch, w in zip(text, widths):
        draw.text((x, y), ch, font=font, fill=fill, anchor="l" + anchor[1])
        x += w + tracking
    return total

def vignette(img):
    px = img.load()
    cx, cy = W / 2, H / 2
    maxd = (cx ** 2 + cy ** 2) ** 0.5
    for yy in range(0, H, 2):
        for xx in range(0, W, 2):
            d = ((xx - cx) ** 2 + (yy - cy) ** 2) ** 0.5 / maxd
            f = 1 - 0.35 * d * d
            r, g, b = px[xx, yy]
            v = int(r * f), int(g * f), int(b * f)
            px[xx, yy] = v
            if xx + 1 < W: px[xx + 1, yy] = v
            if yy + 1 < H: px[xx, yy + 1] = v
            if xx + 1 < W and yy + 1 < H: px[xx + 1, yy + 1] = v

def make_cover(title, slug, logo):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    vignette(img)
    d = ImageDraw.Draw(img)

    # Real Artispreneur red emblem logo, top center
    emblem = logo.resize((150, 150), Image.LANCZOS)
    img.paste(emblem, (W // 2 - 75, 52), emblem)

    # Eyebrow
    fe = ImageFont.truetype(SANS_BOLD, 30)
    tracked_text(d, (W // 2, 248), "ARTISPRENEUR ACADEMY", fe, GOLD, tracking=10, anchor="mt")

    # Thin gold rule
    d.line([W // 2 - 120, 288, W // 2 + 120, 288], fill=GOLD_DIM, width=2)

    # Title — shrink to fit, wrapped, block must end above the footer zone
    TITLE_TOP, TITLE_BOTTOM = 318, 596
    title = title.strip()
    size = 84
    best = None
    while size >= 40:
        ft = ImageFont.truetype(SERIF_BOLD, size)
        max_chars = max(14, int(900 / (size * 0.52)))
        lines = textwrap.wrap(title, width=max_chars)
        if len(lines) > 3:
            size -= 4
            continue
        widths = [d.textlength(l, font=ft) for l in lines]
        lh = int(size * 1.22)
        if max(widths) <= 1080 and lh * len(lines) <= (TITLE_BOTTOM - TITLE_TOP):
            best = (ft, lines, lh)
            break
        size -= 4
    if best is None:  # last-resort fallback
        ft = ImageFont.truetype(SERIF_BOLD, 40)
        lines = textwrap.wrap(title, width=30)
        lh = int(40 * 1.22)
        best = (ft, lines, lh)
    ft, lines, lh = best
    total_h = lh * len(lines)
    y0 = TITLE_TOP + (TITLE_BOTTOM - TITLE_TOP - total_h) // 2
    for i, line in enumerate(lines):
        d.text((W // 2, y0 + i * lh), line, font=ft, fill=WHITE, anchor="ma")

    # Footer tag — bigger, brighter, clear margin from title block
    ff = ImageFont.truetype(SANS_BOLD, 30)
    tracked_text(d, (W // 2, H - 44), "ART MEANS BUSINESS", ff, GOLD_BRIGHT,
                 tracking=8, anchor="mb")

    path = os.path.join(OUT, f"{slug}.jpg")
    img.save(path, "JPEG", quality=90)
    print("wrote", path)

def main():
    logo = Image.open(LOGO).convert("RGBA")
    with open(os.path.join(REPO, "data/courses.json")) as f:
        data = json.load(f)
    courses = data if isinstance(data, list) else data.get("courses", data)
    for c in courses:
        make_cover(c["title"], c["slug"], logo)
    print(f"done: {len(courses)} covers")

if __name__ == "__main__":
    main()
