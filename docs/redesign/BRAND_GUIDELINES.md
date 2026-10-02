# Brand Guidelines & Design System — Artispreneur App

## Brand identity
| | |
|---|---|
| Name | Artispreneur |
| Tagline | *Art Means Business.* |
| Positioning | The System of Record and Agent of Record for independent artists, labels and managers — the number one in the world |
| Values | **Quality · Professionalism · Accessible · Effective · Fun** |
| Voice | An experienced industry mentor: credible, direct, on the artist's side. Celebrate real wins; no hype. |

### Voice by value
| Value | Sounds like | Never sounds like |
|---|---|---|
| Quality | "Your EPK is Label-Grade: 94/100." | "Your amazing EPK is ready!!!" |
| Professionalism | "Add a booking email so venues can reach you." | "Oops! Something's missing 😅" |
| Accessible | "A split sheet records who wrote what, so everyone gets paid." | Unexplained jargon |
| Effective | "Next: send it to 5 venues in Chicago." | "Generate 20 more posts!" |
| Fun | "First EPK shared — that's a real milestone." | Streak guilt, fake countdowns |

## Color (app tokens — `app/globals.css`, use these, never raw hex in components)
| Token | Value | Use |
|---|---|---|
| `--ap-brand` | `#C0272D` Artispreneur Red | Primary buttons, key accents, logo |
| `--ap-brand-deep` | `#961C21` | Hover/pressed brand |
| `--ap-gold` | `#D97706` | Stars, callouts, premium highlights |
| `--ap-gold-soft` | `#FDF3DF` | Callout backgrounds |
| `--ap-ink` / `--ap-ink-soft` / `--ap-ink-faint` | `#0D0D12` / `#53545E` / `#9A9BA5` | Text levels |
| `--ap-bg` / `--ap-bg-muted` / `--ap-line` | `#FFFFFF` / `#F5F6F8` / `#E8E9ED` | Surfaces, hairlines |
| `--ap-success` / `--ap-warn` / `--ap-danger` | `#15803D` / `#B45309` / `#DC2626` | Status |

**To settle (decision needed):** the brand skill defines gold as `#F5C100` (laurel gold);
the app uses `#D97706` (amber) because `#F5C100` fails contrast as text on white. Proposal:
keep `#F5C100` for the logo/laurel and decorative borders only; keep `#D97706` for any gold
text or icons. Never red text on gold.

Artist-facing outputs (EPKs) use their own dark design system (EPK Design System v2,
`lib/epk/epk-builder-engine.ts`) so the artist's brand leads, not ours.

## Typography
Headings: `font-display` (serif family per brand: Georgia / Playfair Display). Body and UI:
`font-sans` (Inter). Scale: 12 (labels, uppercase, tracked) · 14 (UI) · 16 (body,
leading-relaxed) · 22 (H3) · 28 (H2) · 36 (H1) · 48 (display). Headings bold, tracking-tight.

## Spacing & shape
4-pt scale (`--ap-space-1` 4px → `--ap-space-12` 48px). Radius: 4 (inputs, chips), 8
(buttons), 12 (cards), full (pills). Shadows: `--ap-shadow-sm` for cards, `--ap-shadow-lg`
for menus/modals only.

## Components
- **Buttons:** primary (brand fill, white text), outline, ghost. One primary per screen, worded as the outcome ("Build my EPK").
- **Cards:** `bg-card border-line rounded-ap shadow-ap`; marketplace cards always show a preview.
- **Forms:** label above field, helper text below, errors in words + `--ap-danger`, focus ring visible.
- **Progress:** readiness bar (0–100) + tier word (Not Ready → Label-Grade) + stage chip.
- **Celebration (Fun):** a short, tasteful confirmation on real milestones (first save, first share, Label-Grade). Respects reduced motion.

## Layout
Max width 1280px; `px-4 md:px-6`; grid 1 col (phone) / 2–3 (tablet) / 3–4 (desktop).
Every page has loading, empty, error and success states.

## Accessibility (WCAG 2.2 AA)
Contrast ≥ 4.5:1 for text; visible `:focus-visible` ring; full keyboard use; labels on all
inputs; alt text; `prefers-reduced-motion` respected; 200% text zoom without breakage;
plain language.

## Motion
Hover: `transition-colors duration-200`. Modals: fade + slight scale. Loading: skeletons,
not spinners, for lists. No autoplay audio.
