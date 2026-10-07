# Handoff spec — The Artist Vault, Vault Contracts, The Artist Shop

Stack: Next.js 14 App Router, Tailwind 3, Design System v2 "Laurel". Tokens live in `app/globals.css` (`--ap-*`) and are exposed to Tailwind as `brand`, `gold`, `ink`, `ink-soft`, `ink-faint`, `line`, `muted`, `card`, `rounded-ap`, `shadow-ap`. Primitives: `components/ui/primitives.tsx`, `components/ui/button.tsx`. Navigation source of truth: `lib/ia.ts`. Product names: `PRODUCT_AREAS` in `lib/brand.ts`.

## Overview

| Screen | Route | File | Job |
|---|---|---|---|
| Vault overview | `/app/vault` | `app/(app)/app/vault/page.tsx` | See everything you own; how complete your Vault is. Replaces `/app/record` (redirects). |
| Business identity | `/app/vault/identity` | `.../vault/identity/page.tsx` + `components/vault/IdentityForm.tsx` | Save legal/business facts once; they pre-fill every contract. |
| Contracts list | `/app/vault/contracts` | `.../vault/contracts/page.tsx` | See and filter your contracts by status. |
| Template picker | `/app/vault/contracts/new` | `.../contracts/new/page.tsx` + `TemplatePicker.tsx` | Find the right agreement among 30. |
| Builder | `/app/vault/contracts/new?template=<id>` | same page + `ContractBuilder.tsx` | Five numbered steps, pre-filled from the Vault and catalog. |
| Contract | `/app/vault/contracts/[id]` | `.../contracts/[id]/page.tsx` + `ContractViewer.tsx` | Read, edit, AI-fill, download, print, upload signed copy, see history. |
| Shop | `/app/shop` | `app/(app)/app/shop/page.tsx` | Everything you can get done. Replaces `/app/marketplace` (redirects, including sub-paths). |
| Public contracts | `/contracts` | `app/(marketing)/contracts/page.tsx` | SEO landing page; cards send people to signup, then straight into the builder. |

## Layout

- Page container: `mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10` (identity: `max-w-3xl`, because it's a single form).
- Vertical rhythm between blocks: `space-y-6` (24px, `--ap-space-6`); Vault overview uses `space-y-8` (32px) because it has more top-level sections.
- Two-column screens (builder, contract): `grid gap-6 lg:grid-cols-[1fr_20rem]` (builder) and `lg:grid-cols-[1fr_18rem]` (contract). The right rail is `lg:sticky lg:top-20 lg:self-start` so risk flags stay visible while scrolling the document. Below `lg` the rail stacks **under** the main column (main task first on a phone).
- Card grids: `grid gap-3 sm:grid-cols-2 lg:grid-cols-3` (picker, Shop shelves); Vault shelves are `sm:grid-cols-2` (longer body copy).

## Design tokens used

| Token | Value | Usage |
|---|---|---|
| `--ap-brand` / `bg-brand` | #C0272D | One primary action per screen ("New contract", "Create my contract", "Save to my Vault"); step numbers; selected side radio border |
| `--ap-brand-deep` | #9A1F24 | Primary hover; error text; red-flag count text |
| `--ap-gold` / `bg-gold` | #F5C100 | "Draft with Artie" button (premium AI moment); yellow risk dot; AI proposal border |
| `--ap-gold-soft` | #FFF8D6 | AI proposal panel tint; warn `Notice` |
| `--ap-success` | #15803D | "N details filled from your Vault"; green risk dot; signed-copy icon; privacy lock icons |
| `--ap-bg-muted` (parchment) | #F9F6EF | App background; catalog-picker well; table header cells |
| `--ap-line` | #E8E1D3 | Card borders, table borders, dividers |
| `--ap-ink` / `ink-soft` / `ink-faint` | #1A1A1A / #4A4A4A / #6B665C | Text hierarchy. `ink-faint` passes AA (5.3:1 on parchment) and is used for eyebrows and metadata only |
| `--ap-radius` / `rounded-ap` | 14px | Cards, inputs (`.ap-input`), notices |
| `--ap-radius-md` | 10px | Buttons (`Button` sizes sm/md) |
| `--ap-radius-full` | 9999px | Category chips, status filters, badges |
| `--ap-shadow-sm` / `shadow-ap` | see globals | Cards at rest / document sheet |
| `--ap-shadow-lg` | see globals | `.ap-card-interactive` hover |
| `--ap-font-display` | Playfair Display 700 | Page titles (`text-3xl`), card titles (`text-lg`), contract `h1` (1.5rem, centered) and `h2` (1.15rem) |
| `--ap-font-sans` | Inter | Everything else |
| `--ap-leading-loose` | 1.7 | Contract body (`.ap-contract`) |
| `--ap-transition-base` | 200ms ease | Card hover border/shadow; card lift is 2px and disabled under `prefers-reduced-motion` |

New shared classes (in `app/globals.css`):
- `.ap-input` (in `@layer components`, so utilities can override padding/height): 14px radius, `line` border, `card` fill, 8×12px padding, 14px text; focus = brand border + 3px brand ring at 12% alpha.
- `.ap-contract`: legal-document typography for rendered Markdown, including GFM tables. Two-column tables with an empty header row (the Cover Sheet) hide the header and fix the label column at 34%.
- `.ap-print-area` / `.ap-no-print`: on print, only the contract sheet is visible; the shell, toolbar and sidebars are hidden.

## Components

| Component | Variant | Props | Notes |
|---|---|---|---|
| `TemplatePicker` | in-app / public | `cards`, `categories`, `hrefFor` (`{id}` placeholder), `ctaLabel` | Client-side search over title + summary + party names; category chips are toggle buttons with `aria-pressed`; result count is `aria-live="polite"`. |
| `ContractBuilder` | — | `template` (no body text), `identity`, `identityFromVault`, `defaultSide`, `terms`, `tracks`, `rightsLabels` | Step 2 opens collapsed (summary + Edit) when ≥3 Vault fields exist **and** a legal name is present; otherwise opens expanded. Never receives the 400 KB template library. |
| `IdentityFields` / `IdentityForm` | embedded / standalone | `value`, `onChange`, `idPrefix` | 13 fields in 4 groups (You, Your business, Address, Royalties). Hints under legal name, company, type, state, IPI. |
| `ContractViewer` | — | `id`, `status`, `body`, `signedFileName` | Toolbar, AI proposal panel, document/editor, signed-copy card. |
| `ContractDocument` | — | `markdown` | `react-markdown` + `remark-gfm` inside `.ap-contract`. |
| `Badge` (status) | neutral / gold / dark / green | — | Draft / Final / Sent / Signed (Archived = neutral). |
| `EmptyState` | — | — | Contracts list with zero contracts shows four quick-start templates; Split Sheet is the primary button. |

## States and interactions

| Element | State | Behavior |
|---|---|---|
| Side choice (builder step 1) | Selected | `role="radio"` + `aria-checked`; brand border, red tint `#FDF0F0`, filled dot |
| "Create my contract" | Loading | Label "Creating…", disabled; on success routes to `/app/vault/contracts/[id]?new=1` |
| "Create my contract" | Error | Red notice above the button with `role="alert"`; server message shown verbatim (e.g. "That track isn't in your catalog.") |
| Missing legal name on submit | Blocked | Opens step 2 editor and shows "Add your legal name…" (no request sent) |
| Status select | Change | Optimistic; reverts and shows error if the PATCH fails; logs `status_changed` |
| "Edit text" | Editing | Monospace textarea (min 70vh); Save disabled until text changes; Cancel discards |
| "Draft with Artie" | Loading | "Artie is drafting…", all toolbar actions disabled; disabled while editing |
| "Draft with Artie" | Result | Gold-bordered panel with the full proposal, **Keep this draft** (primary) / **Discard**. Nothing is saved until Keep. Success message counts remaining `[TO CONFIRM]` items |
| "Draft with Artie" | Not configured / rate limited / incomplete | Error notice; contract unchanged (503 / 429 / 502) |
| Download | Click | Native download of `.md`; logged |
| Print / PDF | Click | `window.print()`; only the document prints |
| Signed copy | Empty | Explanation + "Upload signed copy" (PDF/JPG/PNG ≤15 MB) |
| Signed copy | Present | File name + View (opens a 60-second signed URL in a new tab, opened synchronously to survive pop-up blockers) / Replace / Remove (confirm dialog) |
| Upload | Success | Status auto-set to Signed; message confirms |
| Identity form | Saved | Green "Saved. New contracts will use this." with `role="status"`; resets to idle on next edit |

## Responsive behavior

| Breakpoint | Changes |
|---|---|
| Desktop (≥1024px, `lg`) | Left rail (256px) with section sub-menu; two-column builder/contract with sticky right rail; picker 3 columns |
| Tablet (640–1023px, `sm`–`md`) | Rail becomes a drawer; right rail stacks under main column; picker and Shop shelves 2 columns; builder field pairs stay 2-up |
| Mobile (<640px) | Bottom tab bar, 4 equal tabs with short labels (Home, Vault, Shop, Agents); all grids 1 column; contract toolbar wraps to two rows; SubNav and category chips scroll horizontally; verified no horizontal page scroll at 390px |

Why the rail stacks under content on mobile: the job is filling the form or reading the contract; risk flags are reference material.

## Edge cases

- **No Vault data:** builder opens step 2 expanded; country defaults to United States; stage name/city/email come from intake + account if present.
- **No catalog tracks:** track picker shows "No tracks yet. Add one…" linking to `/app/catalog/upload`.
- **Track without splits:** split contracts say so and leave the template's blank table for manual entry.
- **Splits ≠ 100%:** saved anyway (it's a draft) but the engine returns a warning; the contract page counts blanks.
- **Long names / titles:** list rows `truncate`; card titles wrap; values clipped server-side (names 200, answers 1,200, body 400,000 chars).
- **Pipes in user input:** replaced with `/` so Markdown tables can't break.
- **Migration 024 not applied:** every Vault page shows a warn `Notice` naming the migration instead of erroring.
- **Signed out:** pages show "Sign in to…" notices; APIs return 401.
- **Archived contracts:** hidden from the default "Active" filter; reachable via the Archived chip.

## Animation / motion

| Element | Trigger | Animation | Duration | Easing |
|---|---|---|---|---|
| `.ap-card-interactive` | Hover / focus-within | Border → gold 75%, shadow → lg, lift 2px (lift only without reduced motion) | 200ms | ease |
| Buttons, chips, links | Hover | Colour change | 200ms | ease (`transition-colors`) |
| FAQ (public) | Open | "+" rotates 45° | Tailwind default 150ms | ease |

No other motion; contracts should feel steady.

## Accessibility notes

- **Focus order (builder):** side radios → step 2 Edit/fields → counterparty fields → track select → deal fields → questions → submit. Sidebar comes after the form in DOM order.
- **Labels:** every input is wrapped in a `<label>`; identity inputs have stable ids (`idPrefix-field`); textarea editor has `aria-label="Contract text"`.
- **Roles:** side choice uses `radiogroup`/`radio`; filters use `aria-pressed` (picker) or `aria-current="page"` (status links); messages use `role="status"` vs `role="alert"`.
- **Colour is never the only signal:** each risk dot has an `sr-only` severity label; status badges carry text.
- **Autocomplete:** your own fields use personal tokens (`email`, `tel`, `street-address`); counterparty fields use `section-other …` so browsers don't autofill your details into their side.
- **Contrast:** all text tokens pass WCAG AA on white and parchment (see token comments in `globals.css`).
- **Keyboard:** everything is a native button, link, input or select; no custom key handling needed. ⌘K palette lists the new Vault and Shop pages automatically from `lib/ia.ts`.
