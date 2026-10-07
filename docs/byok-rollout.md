# BYOK and AI subscriptions

Feature flags default OFF. Merging code does not activate new charges or break existing free chat while setup is incomplete.

## Setup

1. Apply `supabase/migrations/025_user_ai_keys.sql` after existing migrations 006, 017, 018 and 023. Verify grants: no `anon`/`authenticated` access to key ciphertext.
2. Set `BYOK_ENCRYPTION_KEY` to a new 32-byte hex secret through your deployment secret manager. Never commit it. Back it up securely: changing it without re-encrypting rows makes saved keys unreadable.
3. Activate `ARTISPRENEUR_BYOK_ENABLED=true` only after the migration and encryption secret are verified. Free AI now needs a key. Existing paid tiers retain model allowances. Key-table/read/decrypt failures stop AI, never route to our paid key.
4. New plans are proposed monthly USD subscriptions at $19.99 Regular / $199 Unlimited, matching the owner's "like ChatGPT" request. Monthly cadence is an explicit configuration for owner review, not a claim of separate interval confirmation. Set `ARTISPRENEUR_AI_PLANS_ENABLED=true` only when the owner confirms this final commercial configuration and Stripe test checkout/webhooks/portal pass. Existing All-Access and Label seat subscriptions are NOT silently repriced.
5. Checkout uses Stripe inline `price_data`, so no manually created live Price is required. Signed webhooks retrieve the current subscription, sync a separate AI entitlement, and retry on DB failure. New plans have no effect on legacy seat entitlements. Test failures, cancellations, and out-of-order events before selling.
6. Verify real key save/read/delete, cross-user isolation, Google 429/401, provider disconnect, cancellation and portal access. Use a synthetic no-private-data prompt for unpaid Google. Never spend real customer credits for a test without permission.

## Boundaries

BYOK supports agent chat review drafts and the no-tool skill harness. Chat BYOK disables tools that can use our paid sandbox, helper models, video providers, downstream sub-agents or catalogue analysis. It keeps the skill harness's no-tool draft contract. Private artist context is not automatically sent to Google; unpaid Google requests must not include sensitive/confidential/personal information. Key save stores encrypted material only; it does not spend provider credits for validation.

Regular includes 500,000 tokens/day; Unlimited includes a disclosed 5,000,000-token/day individual-use fair-use safeguard. Existing per-user rate limits still apply; no automatic token overages. These are launch safety limits, not an unbounded compute promise. Any remaining standalone AI endpoints must keep existing controls; this PR does not certify all future/new AI endpoints as BYOK-enabled.

Google instructions and notices checked October 7, 2026:
- https://ai.google.dev/gemini-api/docs/api-key
- https://ai.google.dev/gemini-api/docs/rate-limits
- https://ai.google.dev/gemini-api/terms
- https://ai.google.dev/gemini-api/docs/models

OpenAI API usage is billed separately from ChatGPT subscriptions:
https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform
