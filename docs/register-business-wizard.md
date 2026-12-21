# Register your business: flagship wizard, marketplace, order desk

## Semantic model
Artist thinks in outcomes, not agents or skills. Public nouns: Business,
Catalogue, Rights, Releases, Money, Audience, Team. Verbs: Register,
Protect, Release, Collect, Promote, Book.

One object model everywhere: Service -> Order -> Intake -> Run ->
Deliverable -> Receipt. Skill, workflow and agent are backend labels shown
as "handled by" detail, never primary navigation.

Landing flow: Your label workspace and agent -> Register your business
today (free EIN guided setup and P.R.O. guide) -> Pick a service -> How
orders work -> Catalogue, EPK and Directory proof -> pricing as capacity,
not a gate to one-off services.

Service menu groups by artist job: Start your business, Protect your music,
Release, Collect royalties, Grow audience, Book shows. Dashboard semantics:
Today is orders needing artist action, Business is EIN/P.R.O./bank status,
Catalogue is source truth, Orders is runs and receipts, Agent team is who
is handling it, Marketplace is buy the next outcome. Chat is Ask Artie
about an order or record, not the primary workflow.

One status language: Not started, Intake needed, Ready, Agent working,
Needs your review, Submitted, Complete, Needs attention.

## Two EIN modes, one intake
Guided setup: artist drives the official IRS site, wizard gives the exact
answer per screen with copy buttons and checkpoints. Autofill for me:
Playwright portal runner fills non-sensitive fields and stops before
submit, signature, payment, CAPTCHA, identity or credential steps. The
artist reviews and taps submit or takes over. Automation failure falls
back to guided with the same intake and packet, no restart, no charge for
the fallback.

Permissions are separate scopes: store intake, autofill official site,
launch browser automation, save outcome documents. Grants expire in 24
hours and are revocable. SSN, ITIN, full tax ID, bank and passwords are
never collected or stored by the wizard; validation rejects them. The
artist types them only in the official session.

## Order desk
Backend agents are the intake and order desk. Intake agent validates
completeness, permissions and duplicate one-time setups. Registration
agent runs the workflow. QA agent verifies filled fields and deliverable.
Billing and receipt agent quotes, credits back on platform failure before
value, and issues the receipt. Live execution rides the existing
Cloudflare agent runtime and lib/royalties/runner; this build adds the
queue, contracts, adapters and UI, and labels integration state honestly.

Order timeline: received, intake review, needs info or permission,
queued, agent working, needs artist review and submit, submitted,
confirmation received, complete with receipt. Receipt carries order ID,
service, amount or credits, desk, timestamps, inputs hash, redacted
summary, deliverables, confirmation reference if provided, refund or
credit state and support path. Completion writes verified EIN/P.R.O.
status back to the artist record, prevents duplicate one-time orders and
prompts the next setup without forcing a subscription.

## Marketplace and pricing proposal
Free wedge: EIN guided setup, P.R.O. guide, intake and packet. Paid runs
are flat per outcome, buyable one at a time by guests with a free account
created at checkout. Subscribers are never double-charged for included
runs. Credits and bring-your-own-key discount sit underneath; browser
minutes and tokens are internal cost, not the customer price.

Proposed, configurable, not live until Patrick approves: EIN autofill run
$19, P.R.O. registration run $29, split sheet $9, EPK $19.99 one-sheet
and $29 full at artistepks.com. Track registration and unclaimed
royalties prices pending decision. Unit economics: a browser run costs
minutes of compute plus model tokens; flat outcome pricing keeps margin
when runs succeed first try, and credit-back on platform failure protects
trust. Subscription at $20 All-Access, $200 Pro, $25 Label seat remains
capacity pricing.

Patrick decisions: approve or change proposed run prices, which services
are subscription-included, credit pack sizes, BYOK discount rate, refund
window after delivery, and guest checkout account creation copy.

## Legal and terms gates
Live fill stays gated per adapter until a recorded run verifies selectors
and destination terms. IRS: responsible party enters SSN or ITIN and
submits; third-party filing needs signed SS-4 authorization, so the runner
never types it. P.R.O. live filing waits on the section 6 decision and
ASCAP/BMI terms review. SESAC is invitation only. SOCAN guided only.
No bot-check bypass, no credential harvesting, screenshots masked,
retention short, audit trail on every order.

## Reliability
Deterministic state machines for workflow, ledger and order. Autosave and
resume on device, idempotent order keys, field validation before browser
launch, fixture contract tests, failure injection for selector drift,
timeout, session expiry, CAPTCHA pause, validation and network loss,
retry with backoff only on safe steps, duplicate-submit prevention by
stripping submit steps from adapter plans, printable offline packet.
Admin health at /api/register-business/health: adapter versions, gates,
contract checks, no PII. Fixture success never claims live filing success.
