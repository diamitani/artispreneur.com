#!/usr/bin/env python3
"""Generate the default Open Graph / Twitter share image (1200x630) from the real logo and brand palette."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "og-default.png"
LOGO_PATH = ROOT / "public" / "artispreneur-logo.png"
DISPLAY_FONT_PATH = ROOT / "app" / "fonts" / "PlayfairDisplay-variable.ttf"
SANS_FONT_PATH = ROOT / "app" / "fonts" / "PlusJakartaSans-variable.ttf"

WIDTH, HEIGHT = 1200, 630

# Artispreneur Design System v2 ("Laurel") from app/globals.css
PARCHMENT = (249, 246, 239)   # #F9F6EF
WHITE = (255, 255, 255)
INK = (26, 26, 26)            # #1A1A1A
INK_SOFT = (74, 74, 74)       # #4A4A4A
BRAND = (192, 39, 45)         # #C0272D
GOLD = (245, 193, 0)          # #F5C100
GOLD_INK = (122, 92, 0)       # #7A5C00
LINE = (232, 225, 211)        # #E8E1D3


def load_font(path: Path, size: int, weight: int | None = None) -> ImageFont.FreeTypeFont:
    font = ImageFont.truetype(str(path), size)
    if weight is not None:
        try:
            font.set_variation_by_axes([weight])
        except Exception:
            pass
    return font


def main() -> None:
    canvas = Image.new("RGB", (WIDTH, HEIGHT), PARCHMENT)
    draw = ImageDraw.Draw(canvas)

    # Outer editorial card
    card_margin = 40
    card_box = (card_margin, card_margin, WIDTH - card_margin, HEIGHT - card_margin)
    draw.rounded_rectangle(card_box, radius=24, fill=WHITE, outline=LINE, width=2)

    # Top brand accent bars (red + gold)
    draw.rectangle((card_margin + 24, card_margin, WIDTH - card_margin - 24, card_margin + 8), fill=BRAND)
    draw.rectangle((card_margin + 24, card_margin + 8, card_margin + 260, card_margin + 13), fill=GOLD)

    # Real Artispreneur logo mark
    logo = Image.open(LOGO_PATH).convert("RGBA")
    logo_size = 112
    logo.thumbnail((logo_size, logo_size), Image.Resampling.LANCZOS)
    logo_x = 104
    logo_y = 112
    canvas.paste(logo, (logo_x, logo_y), logo)

    # Eyebrow label beside the logo
    eyebrow_font = load_font(SANS_FONT_PATH, 22, 700)
    draw.text((logo_x + logo.width + 24, logo_y + 24), "ARTISPRENEUR", font=eyebrow_font, fill=BRAND)
    sub_eyebrow_font = load_font(SANS_FONT_PATH, 20, 500)
    draw.text((logo_x + logo.width + 24, logo_y + 56), "www.artispreneur.com", font=sub_eyebrow_font, fill=GOLD_INK)

    # Main headline
    title_font = load_font(DISPLAY_FONT_PATH, 62, 700)
    draw.text((104, 260), "AI Operating System", font=title_font, fill=INK)
    draw.text((104, 332), "for Music Businesses", font=title_font, fill=INK)

    # Plain factual tagline (no invented stats or claims)
    body_font = load_font(SANS_FONT_PATH, 28, 500)
    draw.text(
        (104, 434),
        "Contracts, EPKs, catalog splits, PRO setup, and music business skills.",
        font=body_font,
        fill=INK_SOFT,
    )

    # Bottom laurel gold hairline + domain anchor
    draw.line((104, 514, WIDTH - 104, 514), fill=LINE, width=2)
    footer_font = load_font(SANS_FONT_PATH, 22, 600)
    draw.text((104, 530), "Art Means Business", font=footer_font, fill=BRAND)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(OUT, format="PNG", optimize=True)
    print(f"Wrote {OUT} ({WIDTH}x{HEIGHT})")


if __name__ == "__main__":
    main()
