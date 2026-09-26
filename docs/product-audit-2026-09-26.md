# Artispreneur product audit — September 26, 2026

This implementation pass treats the two supplied audit briefs as evidence. It does not change Stripe prices, billing intervals, or entitlement rules: those remain an owner decision until the configured Stripe products and access matrix are verified.

| Evidence | Issue | Severity | Fix in this pass | Acceptance check | Owner decision |
| --- | --- | --- | --- | --- | --- |
| `components/marketing/SiteHeader.tsx` | Seven first-click choices and a clipped mobile link rail dilute the first action. | P1 | One roadmap CTA; compact desktop navigation; accessible mobile menu. | At 320px and 390px there is no horizontal nav rail, and the menu opens/closes with a labelled control and Escape. | No |
| `app/(marketing)/page.tsx` | Hero offered competing agent, sign-up, and discovery starts. | P1 | One task-led CTA: “Get my free roadmap”; supporting explanation link. | The hero’s primary CTA starts `/intake`. | No |
| `app/(marketing)/intake/page.tsx`, `components/intake/OnboardingWizardStepper.tsx` | Default intake could claim a configured workspace before an account or server persistence existed. | P0 | Make the roadmap interview the only public intake and remove the contradictory default stepper path. | `/intake` shows a roadmap flow and never claims the workspace is configured before sign-in. | No |
| `components/intake/IntakeWizard.tsx` | A visitor could reach a protected desk after a result with unclear save semantics. | P0 | Show the roadmap first; account creation explicitly saves/continues it; answers remain locally available until saved. | Complete intake, choose “Save my roadmap,” create/sign in, and return to `/intake` without repeating questions. | No |
| `app/api/auth/password/route.ts`, `lib/auth/confirm.ts` | Confirmation did not preserve the intended next path; callback protection accepted protocol-relative destinations. | P0 | Add a safe local-next check and include the approved next path in email confirmation redirects. | `next=//example.com` resolves to a local fallback; `/intake` survives email confirmation. | No |
| Auth and directory copy | Signed-in status was described as unlocking contact access despite entitlement gates. | P0 | State that access depends on plan rather than implying sign-in is sufficient. | Login and sign-up pages do not promise contacts solely for logging in. | Access matrix for anonymous, free, directory-purchase, All-Access, and Label |
| `app/(marketing)/pricing/page.tsx`, `lib/products.ts` | Existing public plan copy contains annual/monthly contradictions and unsupported “unlimited everything” language. | P0 | Remove the cross-page monthly contradiction and unsupported unlimited claim without selecting a new price. | The pricing page and live directory-access messages do not make a conflicting monthly claim. | Confirm All-Access Stripe price, recurrence, tokens, and plan inclusions |
| `lib/intake.ts`, `app/api/chat/route.ts` | The agent required optional intake fields that the short public roadmap never collects, so completed sign-ups could receive generic chat. | P0 | Treat only core roadmap answers as required, then inject the owned artist profile into every authenticated chat. | A profile with artist name, genre, career stage, and goal produces artist-specific context in a new chat. | No |
| `app/api/artist-assets/route.ts`, `app/(app)/app/profile/page.tsx` | Artists had no private, intentional place to attach approved bios, lyrics, briefs, audio, or artwork to future agent work. | P0 | Add a size-limited, private asset library; text material is bounded and injected only for its owner. | An authenticated owner can upload an allowed 10 MB-or-smaller asset; another account cannot list or attach it to chat. | Apply migration 015 before enabling uploads |

## First 1,000 users: product operating metrics

Measure privacy-safe events for the primary loop: `roadmap_cta_clicked`, `intake_started`, `intake_completed`, `roadmap_saved`, `auth_started`, `auth_succeeded`, `first_priority_started`, and `first_deliverable_saved`. Review weekly: landing-to-intake start, intake completion, result-to-account save, time-to-first-result, and week-one return. Thumbs feedback records only the sentiment and a bounded agent-response excerpt for V2 triage; it never records the artist's raw prompt. The next milestone is a reliable saved project and deliverable history, protected by project-level RLS, before expanding acquisition spend.

## Explicitly deferred

- Stripe price/interval, checkout total, token terms, and access matrix verification.
- OAuth provider enablement: no provider is advertised until configured and tested.
- Account-backed project/chat/artifact migrations and cross-device persistence: this needs a reviewed migration and RLS test plan.
- Outreach, filings, spending, publishing, contract signing, and sensitive integrations remain approval-gated actions; the agent may draft and organize, not execute them autonomously.
