# Design template — the console shell

Selected October 2, 2026 with the Template Finder skill (PAL → search → recommend).
Scope read as **full app shell**: a light, brand-led dashboard that holds Home, Workspace
(Library, Artist record, Projects, Contacts, Catalog), Marketplace, Agents and Settings.
Constraints: Next.js 14, Tailwind, Phosphor icons, Artispreneur tokens, accessible, phone-friendly,
beginner-maintainable (few dependencies).

## The pick

| Layer | Template | Why it fits | Applied as |
|---|---|---|---|
| **Shell** | shadcn/ui Blocks **sidebar-08** — "an inset sidebar with secondary navigation" ([source](https://ui.shadcn.com/blocks/sidebar#sidebar-08)) | Primary doors + a "recent" group + a secondary group (Settings, My learning) is exactly this model | `ConsoleShell` / `ConsoleSidebar`: muted frame, content floats in a rounded inset panel |
| **Collapse + header** | **sidebar-07** (collapses to icons) and **sidebar-16** (sticky site header) | We already had the icon-rail collapse; the sticky header carries the page title and agent switcher | Kept; skip link added |
| Home checklist | 21st.dev **Onboarding Checklist** (@ravikatiyar162) | A foundation checklist with progress is the One Must Act "1" | `ProgressBar` + checklist in `/app/home` |
| Home stats | 21st.dev **Stats Cards** (@beratberkayg) | Three numbers that answer "where am I?" | `StatTile` |
| Marketplace | 21st.dev **Card Grid** (@ravikatiyar162) | One card shape for skills, prompts, courses, services | Existing skill cards + shelf strip |
| Empty states | 21st.dev **Empty State** (@serafimcloud) | Every list needs a next step, not a blank page | `EmptyState` |

## What we did NOT do, and why
We **adopted the layout patterns, not the packages.** Installing the shadcn sidebar block or the
21st.dev components would add Radix, class-variance-authority, lucide-react, framer-motion and a
second icon family to a codebase that standardizes on Phosphor and its own `--ap-*` tokens. For a
beginner maintainer that is more to break and no better a result. Every pattern above is built with
the existing stack, so there is nothing new to install or update.

**Optional later:** the 21st.dev **Command** (@sean0205, uses `cmdk`) for a ⌘K search across skills,
prompts and outputs. That is the one pick that genuinely needs a new dependency, so it waits for a go-ahead.

## Rules for every console page (so the shell stays one system)
1. Header = `PageHeader` (eyebrow, serif title, one-line subtitle, optional action).
2. Blocks = `Panel`; numbers = `StatTile`; progress = `ProgressBar`; no data = `EmptyState` with one button.
3. Colors and spacing only from `app/globals.css` tokens (no raw hex).
4. Every page has loading, empty, error and success states, a skip link target (`#main-content`), and works at 390px.
5. One primary button per screen, worded as the outcome.

Code: `components/console/kit.tsx`, `ConsoleShell.tsx`, `ConsoleSidebar.tsx`.
