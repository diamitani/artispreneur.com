# Audit rollout gates

## Legacy budget repair
Apply 026_legacy_atomic_budget.sql before shipping the matching lib/budgets.ts, paid-budget wrapper and chat route. The receipt table is server-only. No migration has been applied by the audit work. Test with parallel chat requests and a UTC rollover. Failed streams and missing usage retain their conservative reserve. Completed measured streams settle once. This fixes accounting races; it does not establish the cause of any prior production block. Query the affected account's profile, token_budgets, run receipts and server error logs to distinguish cap exhaustion from missing profile/migration/configuration. Never reset real usage to hide a failure.

## Password sign-in/signup IP forwarding
Default flag is OFF. Before setting SUPABASE_AUTH_IP_FORWARDING_ENABLED=true:
- Verify direct Vercel ingress and absence of an upstream proxy that collapses visitors to one IP. Verify the protected x-vercel-forwarded-for header cannot be supplied by callers.
- Enable IP Address Forwarding in the actual Supabase project's Authentication > Rate Limits settings.
- Store a new sb_secret_ key as SUPABASE_AUTH_SECRET_KEY server-side, never as NEXT_PUBLIC or in a document.
- Run sign-in/signup tests for two separate visitor IPs and verify project rate-limit behavior. This patch covers password auth only, not all OAuth/magic-link routes.

The enabled path fails closed if ingress, IP or secret is missing. The disabled path stays on the existing anon client. A legacy anon/service_role key cannot make Sb-Forwarded-For work.

Sources checked October 7, 2026:
https://supabase.com/docs/guides/auth/rate-limits
https://vercel.com/docs/headers/request-headers

Production multi-connection checks were run against the live project after applying the migration (see ART-25).
