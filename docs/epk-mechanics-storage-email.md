# EPK mechanics, storage and email-copy draft

Status: email-copy delivery is hard-disabled. This PR adds no route, automatic send hook, Resend API call, environment setting or migration. It cannot email anyone, even when RESEND_API_KEY is configured. It supplies a reviewed-format draft preparation function for the later approved integration.

## What production runs now

- `lib/skills/catalog.ts`: the create-an-epk playbook tells the chat to collect facts, validate and call build_complete_epk.
- `app/api/chat/tools.ts`: access check, normalize intake, build kit, save private package, charge only after save, return links.
- `lib/epk/epk-builder-engine.ts`: twelve deterministic steps produce normalized inputs, metadata, engagement, bios, design tokens, HTML and quality/readiness reports.
- `lib/epk/epk-kit.ts`: audience views, storyline/claims audit, brief and filenames.
- `lib/epk/pdf.ts`: Chromium prints designed HTML, not a markdown transcript. Restricted image fetches and disabled scripts.
- `components/epk/EpkManagerDashboard.tsx` and `EpkPhotoEditor.tsx`: saved kit, photo edits and downloads.
- `scripts/build-epk-kit.ts`: separate CLI build writes HTML, four PDFs, brief, CSV and JSON into `epk-out/<slug>` by default. These local folders are not automatically created per website user.
- `artispreneur-epk-agent/`: portable downloadable package. Its manifest, skills/*/SKILL.md, subagents/*.md, schemas, templates and docs describe eleven roles and eleven skills. Production chat does not import this package's orchestration. Having those files does not mean eleven independent agents run on each chat build.

Current audience templates change content, section order and accents within one shared dark editorial design system. Genre is presently ignored by generateDesignSystem. This is not yet a creative director choosing from distinct visual systems. Some enrichment-named functions transform supplied data rather than independently researching links. Do not describe them as live research simply because of their names.

## Design variety proposal, not implemented

Keep one verified data contract, then choose among genuinely different layout families. Start with editorial portrait, minimal gallery and bold campaign rather than adding arbitrary CSS variations. Each family needs screen/print templates, typography licenses, image slots and crop rules, density limits, accessibility checks, fixtures for short/long biographies and sparse/full catalogs, and reference screenshots.

Suggested future organization:

```
lib/epk/creative/brief.ts
lib/epk/creative/direction.ts
lib/epk/designs/<family>/screen.ts
lib/epk/designs/<family>/print.ts
lib/epk/designs/<family>/tokens.ts
lib/epk/designs/<family>/manifest.json
tests/epk/designs/<family>/*.test.ts
tests/epk/designs/<family>/fixtures/
```

A creative-director role can choose a family and image treatment from the artist brief. Copy and asset-curation roles can prepare bounded inputs. A reviewer can inspect actual rendered pages and request a limited number of fixes. Numeric scores, factual provenance, tenant checks and final file contracts stay in code. Wiring these roles matters more than creating more markdown files. Use the same verified facts for every concept, show the chosen direction, and do not invent publicity or metrics to fill an attractive layout.

## Actual storage behavior

EPK package JSON (including designed HTML, intake, brief and CSV) is stored in Postgres `epk_packages`, scoped by user_id and id. PDFs are rendered on demand and returned directly, not persistently uploaded. Photo links remain dependent on their external hosts unless explicitly embedded by the CLI. The package API lists the latest100 records; that is a listing limit, not a100-kit retention policy.

EPK writes cap serialized content at roughly500,000 characters, not500KB measured in UTF-8 bytes and not an account-wide quota. Other generated documents use `lib/files/store.ts`: private bucket `agent-files`, metadata `agent_files`,50MiB maximum per file, owner-checked `/api/files/[id]`, then60-second signed download redirect. A failed metadata insert attempts to remove the just-uploaded object.

Neither document path enforces cumulative per-user document usage, warns at80/90%, or safely archives/deletes older versions. Catana's separate audio/asset quota counts catalog_tracks and catalog_assets, not epk_packages or agent_files. A storage/database failure produces a failed save/export; no finished-file claim should be made. No automatic paid upgrade exists in these document paths.

Supabase project billing/quotas are separate from application-level limits. Actual organization plan, spend cap and remaining capacity have not been verified by this PR. Provider docs distinguish object-storage overages/restrictions from database disk read-only behavior. Do not promise unlimited storage, automatic capacity increases, or that deleting files immediately clears an averaged billing restriction.

Before scaling: add a unified document usage ledger and quota checks, explicit retention/version policy, cleanup with owner approval, provider usage alerts, and durable first-party asset storage. Schema changes and account/billing settings require a separate approved change.

## Email draft and activation contract

`lib/email/epk-copy-draft.ts` prepares text/HTML only after a current server-verified, email-confirmed account user and owner-scoped saved kit lookup. Never use the artist's booking email as the recipient. Uses the existing product sender/reply address conventions. No attachment, CC/BCC, bearer token, tracking pixel or expiring storage URL.

Subject: Your EPK is saved | Artispreneur

The draft tells the artist their EPK is in My EPKs, links to the kit, asks them to sign in with the same account and choose Download PDF, and explains that the link opens the current saved kit including later edits. It makes no promise of a frozen PDF copy or successful PDF render. It reminds them to check facts/photos/contact details before sharing.

Activation requires separate approval and implementation:

1. Resolve current Auth user using server Auth, including email_confirmed_at. Existing getRequestUser returns only id/email and is insufficient by itself for confirmation.
2. Trigger only after successful save and entitlement settlement. Wizard and chat both need coverage. Photo edits should not spam duplicate emails.
3. Add durable per-generation/version delivery state and retry handling, isolated from the completed document save. Resend idempotency is24hours, not permanent deduplication.
4. Call the existing Resend service with the reviewed sender/recipient/copy, track delivery failures and allow a deliberate resend. Never let an email failure erase a saved kit or trigger another generation charge.
5. Real sends, sender-domain verification, environment changes, migrations and billing remain out of scope here.

## Marketplace recommendation

Recommendation, not a market-demand claim: begin with a curated catalog of finished outcomes and a small partner pilot, not an unrestricted seller upload marketplace.

Good initial candidates: design-family packs, release/press/pitch deliverable packs, and reviewed human EPK finishing or visual-branding services. Sell the result, supported inputs, sample output, revision scope and delivery expectation. Buyers should not need to understand prompts or agent files.

Keep account access, claims audits, metric calculations and document privacy as platform-owned infrastructure. Rights, legal/tax work and royalty disputes need qualified human review, clear limits and no outcome guarantees. Do not let a purchased skill independently send pitches, spend money or publish an artist's private material.

Creator/seller rollout needs versioned manifests, provenance and licensing, fixture-based quality checks, permissions review, support/refund responsibilities and a revocation/update path. Monetization, payouts and commission choices are unapproved and are not implemented in this PR. The portable EPK package can be a product SKU, but it must accurately distinguish installable files from the fully hosted working workflow.

## Provider sources checked

- https://supabase.com/docs/guides/platform/database-size
- https://supabase.com/docs/guides/platform/manage-your-usage/storage-size
- https://resend.com/docs/api-reference/emails/send-email
- https://resend.com/docs/dashboard/emails/idempotency-keys
