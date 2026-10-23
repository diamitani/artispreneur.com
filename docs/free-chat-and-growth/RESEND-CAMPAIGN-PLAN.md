# Resend analytics campaign - PREP ONLY (no sends authorized)

Owner ask (2026-10-23): "maybe even make a resend campaign in that based on
analytics". This is the plan; nothing sends without explicit approval.

## What exists

- lib/email/service.ts: Resend wired (welcome, onboarding drip, receipts),
  active only when RESEND_API_KEY is set. From: hello@artispreneur.com.
- Events available today: GA4 + Vercel Analytics (traffic), Supabase
  (accounts, chat_message_usage per this branch, desk runs, checkouts).
- Newsletter signup form on every marketing page (footer).

## Proposed behavior-triggered campaign (draft)

Goal: convert free signups into active users and BYOK/All-Access upgrades,
using product analytics as triggers. Every email: plain talk, one CTA,
unsubscribe link, no invented stats, no personal-hardship angles.

| # | Trigger (analytics) | Email | CTA |
| - | ------------------- | ----- | --- |
| 1 | Signup, no first chat within 24h | "Your plan is waiting - one question gets it moving" | Open Ask Artie |
| 2 | Free user hits 15 of 20 messages | "You're using Artie hard. Two ways to never wait" | Add own key / see All-Access |
| 3 | Pool-busy card shown 2x in a week | "The free pool keeps filling up - your own key skips it" | BYOK guide |
| 4 | First deliverable completed (EPK/doc) | "You made your first deliverable. Here's what artists do next" | Next roadmap step |
| 5 | 7 days active, still free | "What All-Access adds, in one minute" | Pricing |

Implementation notes (when approved):
- Triggers 1-4 read Supabase state; a nightly Vercel Cron job can evaluate
  and send via lib/email/service.ts. Rate: max 1 campaign email/user/day.
- Resend free tier (3,000 emails/mo, 100/day) covers current scale
  (~22 accounts); verify current Resend plan before enabling.
- Suppression: never email users who opted out or have a payment active
  for trigger 5.
