# Rollout checklist - free chat routing + BYOK (needs owner's go)

None of these ran yet. Order matters; each step is reversible.

## 1. Supabase (production)

- [ ] Apply migration 031 (chat_message_usage + chat_reserve_message /
      chat_refund_message RPCs). Production /api/chat/usage currently 503s;
      this is the likely cause. Verify: GET /api/chat/usage signed in returns
      { limited: true, limit: 20, ... }.
- [ ] Confirm migration 025 (user_ai_keys) is applied (BYOK prerequisite per
      docs/byok-rollout.md).
- [ ] No NEW migration is required by this branch.

## 2. Provider keys for the pool (Patrick's accounts, free tiers)

- [ ] Groq: console.groq.com -> API Keys -> create key (no card). Save as
      Vercel env FREE_POOL_GROQ_API_KEY (production). Optional
      FREE_POOL_GROQ_MODEL (default openai/gpt-oss-120b).
- [ ] Optional second provider: Google AI Studio free-tier project key as
      FREE_POOL_GOOGLE_API_KEY (default model gemini-2.5-flash-lite).
- [ ] Pool order is Groq then Google; when both refuse, users get the honest
      "pool is busy" card with a BYOK call to action.

## 3. Vercel env (production)

- [ ] ARTISPRENEUR_BYOK_ENABLED=true + BYOK_ENCRYPTION_KEY (64 hex;
      `openssl rand -hex 32`; back it up - rotating orphans saved keys).
- [ ] ARTISPRENEUR_FREE_CHAT_PATH unset (pool default) or "gateway" to hold.
- [ ] ARTISPRENEUR_FREE_DAILY_MESSAGES unset (=20) unless a different cap is wanted.
- [ ] Do NOT enable ARTISPRENEUR_CREDITS_ENABLED or AI plan flags as part of
      this rollout (separate billing decisions).

## 4. Verify (QA account, free tier)

- [ ] Settings shows the BYOK card with the four guides; saving a Gemini key
      works; deleting works.
- [ ] Ask Artie as free user: response arrives, header/log shows pool model,
      usage line shows "x of 20 messages left today".
- [ ] After 20 answered messages: daily-limit card with reset time and BYOK CTA.
- [ ] With pool keys removed: gateway path still works (kill switch).

## 5. Analytics fix (before judging conversion)

- [ ] Grant GA4 access or add NEXT_PUBLIC_POSTHOG_KEY (PostHog code is
      already in the repo) so visitor -> intake -> signup -> first message ->
      paid is measurable with denominators.
- [ ] Filter internal/test traffic (Patrick's devices, QA accounts) from the
      funnel numbers.

## 6. Conversion redesign candidates (after measurement)

Ordered by expected friction removed per benchmark practice:

1. Let intake finish BEFORE account creation (it does) AND show the plan
   preview before the signup wall - prove value first (freemium benchmark
   signup rates assume product value is visible pre-signup).
2. Add Google OAuth to /signup and /login (one-click vs email+password).
3. Cut intake from 11 questions to the 4-5 that change the plan; ask the
   rest inside the workspace (progressive profiling).
4. Carry the free-message story onto pricing ("20 free messages a day,
   bring your own key for unlimited") once the pool is live and measured.
5. Artie tips (shipped in this branch) - watch data-artie-tip show/click
   counts before adding more.

## Out of scope / parked

- Instagram DM campaign (paused by owner).
- Resend analytics campaign: prep plan only, see RESEND-CAMPAIGN-PLAN.md.
  No sends authorized.
- Stripe webhook + $9.99 price reactivation (known checkout blocker from
  2026-10-20 trace) - still needs Patrick's "fix it".
