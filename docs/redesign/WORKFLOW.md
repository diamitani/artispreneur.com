# Workflow — how a change gets built and shipped

## Getting started
1. `git clone https://github.com/diamitani/artispreneur.com && cd artispreneur.com`
2. `cp .env.example .env.local` and fill the values (see SETUP_GUIDE.md).
3. `npm install`
4. `npm run dev` → open http://localhost:3000

## Every change, in this order
1. **Branch:** one branch per change.
2. **One page or one skill at a time.** Finish it, check it, log it in BUILD_LOG.md ("it is good"), then start the next.
3. **Check the five values** (PRD.md table) before calling it done.
4. **Run the checks locally:**
   - `npm run lint` — code style
   - `npx tsc --noEmit` — types
   - `npm test` — skills load, EPK engine, One Must Act (20 tests)
   - `npm run test:epk:render` — EPK pages in a real browser (needs Playwright)
   - `npm run build` — production build
5. **Pull request:** CI runs lint → typecheck → tests → build. Vercel makes a preview link.
6. **Merge** to `main` → Vercel deploys production.

## Adding or changing a skill
1. Edit its package in `lib/skills/catalog.ts` (playbook, inputs, deliverables, starter).
2. Make sure a product with the same slug exists in `lib/products.ts`.
3. `npm test` — `tests/skills-load.test.ts` fails if anything is missing.
4. If the skill has a structured output (like the EPK), put the logic in `lib/<skill>/` with its own tests.

## Database changes
1. Add `supabase/migrations/0NN_name.sql` (never edit an applied migration).
2. Enable RLS and add policies in the same file.
3. Apply in Supabase (SQL editor or CLI) on staging, then production, **before** deploying code that uses it.
4. Update TypeScript types and API routes.

## Testing checklist (per page)
Phone width (390px) · keyboard only · form validation · loading, empty, error, success
states · signed-out redirect · data saved and visible after refresh · another account
cannot see it.

## Code standards
TypeScript strict, no `any` in new code · tokens from `globals.css`, no raw hex in
components · zod for API input · server-only secrets · escape all user text in HTML output.
