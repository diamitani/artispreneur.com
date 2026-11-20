# Computer use: paid-only, not launched

Rates are PROPOSED, not approved for sale. No vendor account, spend or pilot is authorized. No provider adapter or public start endpoint exists. All three switches must be true before reservation: credit sales, computer use, computer rates approved. None were enabled by this change.

## Proposed E2B Hobby starting shape

2 vCPU +4 GiB: 2*$0.000014 +4*$0.0000045 = $0.000046 per second. Charge vendor cost /0.70 /$0.01, rounded upward once per task. Proposed compute-only prices:

| Maximum task | Cost cap | Prepaid paid-credit hold |
|---|---:|---:|
|1 minute|$0.00276|1 credit|
|10 minutes|$0.0276|4 credits|
|30 minutes|$0.0828|12 credits|

Model tokens, storage, browser, network, taxes and payment processing are NOT included in these compute examples. A runner must either prohibit each additional billable resource or include a verified maximum in its quote BEFORE reservation. BYOK and free/subscription credits do not fund computer use. Model usage must have a separate reserved cap, or be explicitly included in the additional cost cap, never both.

The prepared 044 migration atomically reserves purchased credits only. Duplicate task starts deny a second launch; settlement is ownership-checked and idempotent. Unused credits return to paid balance. Missing cost leaves the hold intact for reconciliation. Costs beyond the quote are an operator incident, not permission to debit more. Migration is NOT applied and SQL has not run against Postgres.

## Required before any execution adapter

User accepts a task cap. Reserve the entire verified worst-case cost before vendor creation. Persist the vendor task ID and unique task key. Provider-enforced timeout must include creation/startup, shutdown, retries and any billing increment. No extensions or retries beyond the reservation. Watchdog terminates at the cap. Crash recovery reconciles provider usage before refund. Unknown cost retains the hold, with a support/reconciliation path. Do not enable until concurrency, duplicate launch, crash recovery and actual billing have been tested. Current code is an accounting foundation, NOT a cost-guaranteed execution service.

## No-upfront billing evidence, checked 2026-11-18

E2B official docs: Hobby $0/month, 1-hour continuous sessions,10 concurrent; per-second compute; automatically charged at the start of each month for prior-month use. This is the best documented no-base-fee/no-prepayment candidate. Pro adds $150/month, not required for the starting shape. Account eligibility/card authorization still unverified. https://docs.e2b.dev/billing and https://e2b.dev/pricing

Vercel Hobby pauses at quota; paid overage needs Pro, whose monthly credit is $20. Not a guaranteed zero-base-fee paid scale path. https://vercel.com/docs/sandbox/pricing

Daytona Starter is $0 +compute, but official billing supports prepaid organizations and a $10 minimum top-up. Postpaid availability for a new account is unverified. Current official rates also differ from older comparisons. https://www.daytona.com/pricing and https://www.daytona.com/docs/billing

Prepaid customer credits do not ensure zero personal cash outlay. Payment fees, refunds/chargebacks, taxes, Stripe payout timing, vendor billing timing and failed termination can still create exposure. A funded operating buffer and verified limits are launch prerequisites, not supplied by this code. No promise of zero out-of-pocket cost is made.
