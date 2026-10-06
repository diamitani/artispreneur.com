# CEO review — The Artist Vault, The Artist Shop, and Vault Contracts

Date: 2026-10-06 · Reviewer: plan review (CEO lens) · Status: **Approved with scope changes (below)**

## The ask

1. Fold the standalone Contract Agent (`diamitani/contract_agent`, a separate v0/Vercel app with its own auth, Stripe and Python backend) into Artispreneur.
2. Contracts must be **secure**: artists see their contracts, create personalized ones, and have them **pre-filled from their Artist Record**.
3. Rename the "CMS-like" half of the app to **The Artist Vault** (record, catalog, files, outputs, contracts) and the "store-like" half to **The Artist Shop** (skills, services, directory, marketplace). Reorganize branding and Supabase integration to match.

## 1. Does the premise hold?

**Yes, and it is the right call.** Three reasons:

- **One record, many outputs is our whole thesis.** The IA v2 doc already says "HubSpot for artists: one record every tool reads." A contract is the highest-stakes output an artist makes, and today it is the one output that does *not* read the record (the separate app asks for name, address and splits from scratch). Pulling contracts in turns the record from "nice context for the chatbot" into "saves you real typing on a legal document." That is the demo moment.
- **Two products, one founder, zero leverage.** The standalone contract app duplicates auth, billing, Supabase, and deployment. Each is a place to break. Folding it in deletes a whole surface area and lets every Artispreneur member get contracts at no extra cost to us.
- **"Vault" and "Shop" are words artists already understand.** "Record" and "Library" are internal words (we coined them in IA v2). "Marketplace" is generic. The public site *already* says "Artist Shop" on `/services`, `/pricing`, `/legal/*`; only the signed-in app still says "Marketplace". The rename removes an inconsistency rather than adding one.

What would make this wrong: if artists came to Artispreneur *only* for contracts. They don't; contracts are one job among EPK, release plans, PRO registration and booking. A contracts feature inside the Vault beats a contracts product beside it.

## 2. The 10-star version (and what we ship now)

| Stars | What the artist experiences |
|---|---|
| 3 | A list of contract templates. Fill blanks by hand. (Roughly the old app.) |
| 5 | Pick a template, your name, company, state and email are already filled in. Save it privately. |
| **7 (this release)** | Pick a song from your catalog and the split sheet arrives with the song title, ISRC and every collaborator's split already in it. Your business identity is saved once and used in every contract. Each contract has its risk flags and plain-English "what this affects" next to it. Upload the signed PDF back into the Vault. Every view, edit, download and upload is logged. Optional "Draft with Artie" fills remaining blanks from your answers. |
| 9 | Send for e-signature; counter-party signs in-app; signed status flows back to the catalog split rows (`signature_status`). |
| 10 | The Vault notices: "Your management agreement auto-renews in 30 days", "This track has no signed split sheet", "Your sync license expires before the campaign ends." The record watches your deals. |

**Decision: ship the 7.** The 9 (e-sign) needs a signature provider (DocuSign/Dropbox Sign) and its own security review; it is the next release. The 10 is the reason to build the 7 on a real table with dates and statuses instead of desk-item markdown blobs.

## 3. Scope decisions

**Expand (worth it now):**
- **Catalog → contract prefill.** Choosing a track fills title, ISRC and the full split table from `catalog_splits`. This is the single feature that proves "the Vault knows your business."
- **Business identity on the record** (legal name, entity, address, PRO/IPI, publisher, governing state). Saved once, used everywhere. Stored on `profiles.business_identity`, server-only.
- **Public `/contracts` page** listing all 30 templates. Searches like "split sheet template", "producer agreement template" and "music management contract" are high-intent and free traffic. Each card ends in "Create in your Vault" → signup. This is the go-to-market lever the separate app never had.

**Hold (do not build yet):**
- E-signature and sending to the counter-party. Download + upload-signed-copy covers the job today.
- Moving every existing page under `/app/vault/*` URLs. Ownership mapping in `lib/ia.ts` already makes nav correct; renaming 10+ routes risks breaking deep links, tests and Artie's tool URLs for no artist-visible gain. New pages go under `/app/vault/*`; old pages keep their URLs and sit inside the Vault in the menu.
- Retiring the Python backend logic (FastAPI, Terraform). We port the **library** (templates, metadata, risk flags, questions), not the infrastructure.

**Reduce:**
- Five top-level sections become **four**: Home · The Artist Vault · The Artist Shop · Agents. Record and Library merge into the Vault; the mobile tab bar gets roomier.
- One contract library, not two. The 30-template Contract Agent library becomes the Vault library. The older 10-template engine (`data/contracts`) stays only as the backend for Artie's existing `create_contract` chat tool and MCP endpoint, and is marked for consolidation.

## 4. Risks and how this plan handles them

| Risk | Severity | Mitigation in this release |
|---|---|---|
| Contract data leaks to another artist | Critical | `artist_contracts` and `artist_contract_events` have RLS on, **no policies**, and `anon`/`authenticated` grants revoked: only server routes using the service role can touch them, and every query is scoped by the signed-in user's id. Same proven pattern as `artist_assets` and `artist_contacts`. Signed PDFs go to a **private** `artist-contracts` bucket; downloads use 60-second signed URLs. |
| Contracts get pulled into AI context by accident | High | Contracts are **not** added to `getArtistContext()` (which feeds every chat). Only the explicit "Draft with Artie" button sends one contract's own text to the model. |
| Artist treats a template as legal advice | High | Every contract page and every generated document carries a "not legal advice; have an entertainment attorney review before signing" notice. Risk flags (red/yellow/green) from the Contract Agent show beside the document. |
| AI invents deal terms | High | "Draft with Artie" only fills blanks from supplied facts, must keep clause text intact, and marks anything unknown as `[TO CONFIRM]`. Deterministic prefill always works without AI. Rate limited per user. |
| Rename confuses existing users | Medium | Old URLs keep working (`/app/record` → `/app/vault`, `/app/marketplace` → `/app/shop`). Labels change; muscle memory paths don't break. |
| Migration not applied in production | Medium | All Vault Contracts pages fail soft with a clear "apply migration 024" notice instead of a 500. |

## 5. What "done" means (success metrics)

- **Activation:** % of signed-in artists who create ≥1 contract in their first 14 days. Target 20%.
- **Record pull-through:** % of contracts created with ≥3 fields pre-filled from the record. Target 80%. If it's low, the record isn't being filled, and that is a Home/next-action problem.
- **Catalog link rate:** % of split sheets created from a catalog track. Target 50%.
- **SEO:** `/contracts` indexed and ranking for at least 5 "<contract type> template" queries within 90 days.
- **Zero** cross-account reads in the launch security test (`docs/v1-launch-checklist.md`, add Vault Contracts to it).

## 6. What happens to the other two repos

- `contract_agent`: becomes the **source** for the library. The library is copied in by `scripts/import-contract-library.mjs`, which can be re-run when templates are updated there. Recommend pointing the old app's domain at `artispreneur.com/contracts` once this ships, then archiving it.
- `artispreneur-music-contract-skill`: unchanged. It stays the portable, model-agnostic skill (for ChatGPT/Claude users outside the app); the in-app Vault is the hosted version of the same library.

## 7. Verdict

Build it. Ship the 7-star version: Vault + Shop rename, 30-template secure contract library with record and catalog prefill, signed-copy upload with audit log, and the public `/contracts` SEO page. E-sign is next.
