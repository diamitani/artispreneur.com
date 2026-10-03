# 02 — Design System v2 "Laurel"

Built from the `artispreneur-brand` skill. Token **names** are unchanged from v1 ("Signal"), so every existing screen picked up the new look without edits.

## Color

| Token | Tailwind | Value | Use |
|---|---|---|---|
| `--ap-brand` | `brand` | `#C0272D` Artispreneur Red | Primary actions, eyebrows, the "A" |
| `--ap-brand-deep` | `brand-deep` | `#9A1F24` | Hover on red |
| `--ap-gold` | `gold` | `#F5C100` Artispreneur Gold | Laurel, rules, borders, premium fills. **Never body text on white.** |
| `--ap-gold-soft` | `gold-soft` | `#FFF8D6` Gold Tint | Callouts, highlights |
| `--ap-gold-ink` | `gold-ink` | `#7A5C00` | Gold-family text/icons on light backgrounds (6.3:1) |
| `--ap-ink` | `ink` | `#1A1A1A` Charcoal | Headings, body |
| `--ap-ink-soft` | `ink-soft` | `#4A4A4A` Warm Gray | Secondary text |
| `--ap-ink-faint` | `ink-faint` | `#6B665C` | Labels, captions (5.7:1 on white) |
| `--ap-bg-muted` | `muted` / `parchment` | `#F9F6EF` Parchment | App canvas, section fills |
| `--ap-line` | `line` | `#E8E1D3` | Warm hairlines |

Rules from the brand guide: no red text on gold; red marks the single most important element; gold signals premium.

## Type

| Role | Font | Where |
|---|---|---|
| Display / headings | Playfair Display 500–800 (`font-display`) | Page titles, section titles, numbers in stat tiles |
| UI / body | Inter (`font-sans`, default) | Everything else |
| Eyebrow | Inter 600, 12px, 0.16em tracking, uppercase, red (`.ap-eyebrow`) | Above every title |

Fonts load with `next/font` and the CSS variables sit on `<html>` (fixes v1, where `--font-display` was never defined and headings fell back to system sans).

## Components (`components/ui/`)

| Component | File | Notes |
|---|---|---|
| `ButtonLink`, `Button`, `buttonStyles()` | `button.tsx` | Variants: primary (red), secondary, ghost, gold, dark. Sizes sm/md/lg |
| `BrandLockup` | `primitives.tsx` | Official laurel mark + Playfair wordmark; `tone="dark"` uses the knockout PNG |
| `PageHeader`, `Eyebrow`, `SectionTitle` | `primitives.tsx` | Standard page top |
| `Card`, `Badge`, `StatTile`, `ProgressRing` | `primitives.tsx` | `.ap-card` + `.ap-card-interactive` gold edge on hover |
| `SubNav` | `primitives.tsx` | Section tabs under a page header |
| `EmptyState`, `Notice` | `primitives.tsx` | Every page has loading/empty/error/success states |
| `AppShell`, `CommandPalette` | `components/shell/` | IA v2 frame |

CSS utilities in `app/globals.css`: `.ap-eyebrow`, `.ap-rule` (gold bar), `.ap-paper` (parchment grain), `.ap-card`, `.ap-stage` (charcoal hero with red/gold glow), `.ap-ring`, `.ap-no-scrollbar`.

## Accessibility

WCAG 2.2 AA: text tokens ≥ 4.5:1, visible focus rings, keyboard-complete ⌘K palette, labelled inputs, `aria-current` on navigation, reduced-motion respected, 390px layouts checked.

## Template kit (template-finder, PAL-compiled)

Scope: polishing an existing Next.js app → section-level components. v2 implements these patterns natively in Tailwind + Phosphor so it ships with **zero new dependencies**. Install any of these later for extra motion (each needs `npx shadcn@latest init` first).

| Section | Pick | Why | Install |
|---|---|---|---|
| Hero | A Modern Hero Section · @mdadul | No deps, editorial layout | `npx shadcn@latest add https://21st.dev/r/mdadul/a-modern-hero-section` |
| Features (bento) | Bento Features · @larsen66 | No deps, matches the pillars bento | `npx shadcn@latest add https://21st.dev/r/larsen66/bento-features` |
| Pricing | Adaptive Pricing Section · @vaib215 | lucide only | `npx shadcn@latest add https://21st.dev/r/vaib215/adaptive-pricing-section` |
| Logo / press strip | Marquee Logo Scroller · @ravikatiyar162 | No deps, for future press logos | `npx shadcn@latest add https://21st.dev/r/ravikatiyar162/marquee-logo-scroller` |
| Navbar | Core Header Navbar · @m.kumailalirajpoot | No deps | `npx shadcn@latest add https://21st.dev/r/m.kumailalirajpoot/core-header-navbar` |
| App shell | Dashboard With Collapsible Sidebar · @uniquesonu | Reference for a collapsed rail | `npx shadcn@latest add https://21st.dev/r/uniquesonu/dashboard-with-collapsible-sidebar` |
| Command palette | Command Palette · @dhileepkumargm | No deps | `npx shadcn@latest add https://21st.dev/r/dhileepkumargm/command-palette` |
| Empty states | Empty State · @serafimcloud | Accessible patterns | `npx shadcn@latest add https://21st.dev/r/serafimcloud/empty-state` |
| Onboarding | Multi Step Wizard · @dhileepkumargm | For a future `/intake` refresh (framer-motion) | `npx shadcn@latest add https://21st.dev/r/dhileepkumargm/multi-step-wizard` |
| Settings | Account Settings · @sshahaider | No deps | `npx shadcn@latest add https://21st.dev/r/sshahaider/account-settings` |
