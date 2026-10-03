# Brand Guidelines & Design System — Artispreneur App

## Brand identity
Source: `docs/brand/Artispreneur_Brand_Values_One_Pager.pdf`. In code: `lib/brand.ts`
(the agent's instructions read from it, so the copy never drifts).

| | |
|---|---|
| Name | Artispreneur |
| Tagline | *Art Means Business.* |
| Headline | **The system of record for every independent career.** |
| Positioning | Artispreneur is the Agent of Record for independent artists, labels, and managers: one place where the business of music is organized, executed, and owned. It is built to be the best in the world at that job. |
| Promise | **A business that works as hard as you do.** Log in, meet your agent, and run your career like an on-demand label, from first release to full catalog. |
| Voice | An experienced industry mentor: credible, direct, on the artist's side. Celebrate real wins; no hype. |

### The five values
| # | Value | Line | What it means | Principle |
|---|---|---|---|---|
| 01 | **Quality** | Outputs worth putting your name on. | Every EPK, contract, release plan, and campaign is built to a standard an industry insider would respect on first read. | Premium by default, never a template that looks like a template. |
| 02 | **Professionalism** | Delivered and presented like a real label. | How the work arrives matters as much as the work. Artists should look credible to every manager, booker, and PR contact they meet. | Clean documents, precise language, consistent branding. |
| 03 | **Accessible** | The industry, brought closer. | Constant immersion in resources, guides, contacts, and plain-English explanations so artists understand how the business works. | No gatekeeping. No jargon without an explanation. |
| 04 | **Effective** | Built to produce results, not noise. | We measure ourselves by outcomes: royalties registered, shows booked, press placed. We do not exist to flood the market with more content. | Fewer, better actions that actually move a career. |
| 05 | **Fun** | It is already hard out here. | The process should feel like momentum. Ease of use, quick wins, and a product artists look forward to opening every day. | Joy in the workflow, so the work gets done. |

### The five-question test for everything we ship
1. Is it quality work? 2. Does it look professional? 3. Can any artist use it?
4. Does it produce a result? 5. Is it enjoyable to use?

Every feature, page and agent deliverable must answer yes to all five. The agent runs this
test before handing over any deliverable (`brandValuesPrompt()` in `lib/brand.ts`).

### One-pager layout (reference for branded documents)
Red top and bottom bars with a thin gold rule · logo (red A in gold laurel) top left, tagline
in italic serif top right · serif headline · value cards on parchment (`#F9F6EF`) with a red
left rule, gold numerals, red one-line promise, italic principle · promise box in gold tint
(`#FFF8D6`) with a gold border · footer: tagline left, values right.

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
