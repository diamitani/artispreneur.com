# Setup Guide (beginner-friendly)

You'll do these once. Each step is one action. Never paste a secret key into chat, a
document, or GitHub.

## 1. Install the tools
1. Install **Node.js 20** from nodejs.org (LTS).
2. Install **Git** from git-scm.com.
3. Have accounts on **GitHub**, **Supabase** and **Vercel** (you already do).

## 2. Get the code
1. Open Terminal.
2. Run `git clone https://github.com/diamitani/artispreneur.com`
3. Run `cd artispreneur.com`
4. Run `npm install` (takes 1–2 minutes).

## 3. Connect Supabase
1. In Supabase, open the Artispreneur project → **Project Settings → API**.
2. Copy **Project URL** and **anon public** key. Copy **service_role** key too — this one is secret.
3. In the project folder, run `cp .env.example .env.local`.
4. Open `.env.local` and paste: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
5. In Supabase → **SQL Editor**, run each file in `supabase/migrations/` in number order (001 → 018). Skip any already applied (your launch checklist tracks this).

## 4. Connect AI and payments
1. `AI_GATEWAY_API_KEY` — Vercel dashboard → AI Gateway → API keys.
2. Stripe test keys — Stripe dashboard → Developers → API keys: `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`; webhook secret `STRIPE_WEBHOOK_SECRET` from Developers → Webhooks.
3. Leave optional ones (Sentry, PostHog, HeyGen, Composio) empty for local work — the app degrades gracefully.

## 5. Configure sign-in
1. Supabase → **Authentication → URL Configuration**.
2. Site URL: `http://localhost:3000` for local; add `https://www.artispreneur.com` and your Vercel preview domain to Redirect URLs.

## 6. Run it
1. `npm run dev`
2. Open http://localhost:3000

## 7. Deploy
1. Vercel → the Artispreneur project → **Settings → Environment Variables** → add the same variables (Production + Preview).
2. Push to `main` (or merge a pull request). Vercel builds and deploys.
3. Make sure the production domain is in Supabase Redirect URLs.

## 8. Verify (5 minutes)
- [ ] Home page loads
- [ ] Sign up with a test email; confirmation arrives; you land in the app
- [ ] Run **Create an EPK** → it saves → reload → it's still there
- [ ] Run a second skill (e.g. **Create an artist bio**) → it is **not** locked
- [ ] Log out and back in

## Common issues
| Problem | Fix |
|---|---|
| Build fails | Run `npx tsc --noEmit` and `npm run lint`; read the first error |
| "Storage not configured" in EPKs | Supabase keys missing in `.env.local`, or migration 014 not applied |
| Can't sign in | Redirect URL missing in Supabase Auth settings |
| Agent replies but saves nothing | `AI_GATEWAY_API_KEY` missing, or the account's token budget is used up |
