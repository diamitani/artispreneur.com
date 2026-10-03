# 03 — Build guide and execution handoff

## What changed in this branch

| Area | Files |
|---|---|
| Design system | `app/globals.css`, `tailwind.config.ts`, `app/layout.tsx`, `components/ui/*` |
| IA + shell | `lib/ia.ts`, `components/shell/*`, `app/(app)/layout.tsx` |
| Record read model | `lib/record.ts`, `lib/record-page.ts`, `lib/skills/run.ts` |
| New pages | `app/(app)/app/{home,record,library,marketplace,agents}/page.tsx`, `components/library/LibraryClient.tsx`, `components/marketplace/MarketplaceClient.tsx` |
| Redirects | `app/(app)/app/overview/page.tsx` → Home, `app/(app)/app/agent-services/page.tsx` → Marketplace |
| Sign-in landing | `app/(marketing)/login/LoginForm.tsx`, `app/api/auth/password/route.ts`, `lib/auth/confirm.ts` |
| Marketing | `app/(marketing)/page.tsx`, `components/marketing/SiteHeader.tsx`, `components/marketing/SiteFooter.tsx` |
| Contrast fixes | `text-gold` → `text-gold-ink` on light backgrounds in 5 files |
| Docs | `docs/redesign-v2/*` |

No API routes, migrations or env vars changed. `components/console/*`, `OverviewClient` and `AgentSkillsMarketplace` are no longer used but are kept for one release as a rollback path.

## Checks run (Oct 2, 2026)

- [x] `npx tsc --noEmit` — clean
- [x] `npx next lint` — no new warnings
- [x] `npx next build` — passes
- [x] Visual check at 1440px and 390px: Home (public), app Home, Record, Marketplace, Agents
- [ ] Production check with real Supabase (3 test accounts) — **first Necessity**

## Phase gates

1. **Deployment:** Vercel preview from the PR loads `/`, `/login`, `/app/home`.
2. **Debugging:** 3 fresh accounts: sign up → `/intake` → Home → run "Artist Bio Writer" → item visible in Library. Any failure: root cause before fix.
3. **Merge** only when 1 and 2 pass. Rollback = revert the merge commit.

## Copy-paste prompt for the next agent (Claude Code / Cursor)

```
You are working in the artispreneur.com repo on branch redesign/artist-record-v2.
Read docs/redesign-v2/00..03 and lib/ia.ts first.

Scope (only this):
1. Run: npm ci && npx tsc --noEmit && npx next lint && npx next build. Report results.
2. Start the app with the real .env.local and sign in with a test account.
3. Walk the loop: /intake → /app/home → Marketplace → "Artist Bio Writer" → Run it →
   finish in the desk → confirm the item appears in /app/library and on Home "Recent work".
4. Check /app/record, /app/agents, ⌘K palette, and every old route in the route map
   (docs/redesign-v2/01) at 1440px and 390px.
5. Write findings to docs/redesign-v2/04-production-check.md with screenshots.

Guardrails: do not change API routes, Supabase migrations, Stripe or env vars.
Do not delete files. Do not push to main. Ask before anything outside this list.
Abort and report if sign-in fails or any page returns a 500.
```
