# 29 — Label OS review: what to bring into Artispreneur

> **Written:** October 19, 2026
> **Inputs reviewed:** three documents from the hackathon group, all dated October 19, 2026
> 1. *Label OS: 12-Month Roadmap (Revised)*, by Erin Mitten
> 2. *Label OS Architecture (Working Ideas)*, the six-layer reference architecture
> 3. *AI Label-Grade Agents for Independent Artists: 1-Year Startup Roadmap*, the market research behind both
>
> **Measured against:** `docs/00-game-plan-one-must-act.md` (the master plan) and the code on `main`.

---

## 1. The short version

Label OS is a plan for a **funded startup** (6 people, $1.75M–$2.5M raise) built on one idea: **lead with money the artist can verify.** A free Royalty Health Check finds unregistered songs, agents prepare the filings, and a monthly "Monitor" plan keeps every new release registered.

That idea is good, and **about half of the Label OS architecture already exists in Artispreneur.** Catana is the catalog spine, the MCP gateway and credit wallet are the tool gateway, and ROSTR plus the teams are the orchestration layer. What Artispreneur is missing is the *money hook* and the *rights data* that make the catalog worth paying for.

**Bring in:** the free Health Check (run by hand first), the "every release gets registered" retention loop, the rights fields on the catalog, the "verified" EPK, and the release-blocking split check.

**Leave out for now:** filing claims on an artist's behalf, success fees, venue clean rooms, booking commissions, the fundraise, and the 6-person team. Each one either breaks the game plan's "no multipliers before 1" rule or carries legal risk a solo founder shouldn't take on yet.

**One thing to read carefully:** the research names **Artispreneur as a competitor** in the "AI label / multi-agent artist OS" category and calls that category *saturated, avoid leading with it.* That is free, honest feedback on our positioning (see section 5).

---

## 2. Before anything else: whose idea is this?

Label OS came out of a group hackathon, and the revised roadmap has another author's name on it. Before any Label OS idea goes into Artispreneur's code or marketing, settle in writing:

- Is Label OS a separate company with the group, or are its ideas yours to use in Artispreneur?
- If it's separate, are you a founder in it? That would make Artispreneur a competitor to your own company.

This is a 30-minute conversation now that avoids an ownership fight later, especially since the game plan's exit story depends on owning the artist graph cleanly. 🔑 *Patrick's call.*

---

## 3. Label OS layer by layer, against what already exists

| Label OS layer | What Label OS wants | What Artispreneur already has | Gap |
| --- | --- | --- | --- |
| **People** | Artist, manager roster view, collaborators who only see their tracks | Artist workspace, Label tier ($99/seat) with multi-artist roster, CRM (`021_artist_contacts`) | Collaborator access scoped to single tracks |
| **Orchestration** | A&R Captain plans, a second model critiques, human approval gates, run log and replay | Artie + 7 teams, ROSTR runtime with runs and steps (`017`, `018`), `agent_actions` (`023`), 25-role label pack plan (`docs/label-agents`) | A critique round before anything public; one approval queue for all gated actions |
| **Agent teams** | Rights & Recovery, Release & Monitor, Verified Proof & EPK, Booking, Content (Y2), Ads (Y2) | Skills `register-with-pro`, `claim-tracks-with-pro`, `royalty-readiness`, `upload-track-to-catalogue`; EPK builder; Directory (41k contacts) | These skills give instructions only. Nothing checks registration status or tracks a filing |
| **Tool gateway** | MCP server per domain, entitlements, per-call metering, secrets vault | `/mcp` (public) and `/mcp/account` (OAuth), tier entitlements, credit wallet that reserves and settles every call, BYOK, Composio for per-user OAuth | **Already ahead of Label OS here.** No work needed |
| **Policy & trust** | KYC, consent registry, split signature check, platform-rules guard, clean-room policy | `requires_approval` on skills, contract events log (`024`), RLS on every table | Release-blocking split check; AI-disclosure field; consent record for fan data |
| **Catalog spine** | Tracks, identifiers, contributors, split sheets, releases, royalty ledger, audience | `catalog_tracks` (ISRC, BPM, key, mood, completeness score, sync-ready), `catalog_splits` (master %, publishing %, PRO, IPI, signature status), `catalog_assets`, `catalog_dsp_sync`, split-sheet engine (`lib/catana/split-sheets.ts`), Vault contracts | ISWC, UPC, a real `releases` table, contributor records reused across tracks, registration status per rights stream, split version history, royalty ledger |

**Takeaway:** don't rebuild anything. Every Label OS idea worth taking lands as an addition to Catana, the Vault, or an existing skill.

---

## 4. What to incorporate, in order

Ordered so each step is useful on its own and none of them needs funding or new hires. Every item either grows ARR or strengthens the artist graph, which is the game plan's rule for product decisions.

### 4.1 Royalty Health Check: free, done by hand first *(next 30 days)*

**Why:** it's the only thing in the Label OS plan where the artist sees a dollar figure they can check. That makes it a better front door than "meet your AI team."

**How to start without writing much code:**
1. A free form on the site: artist name, legal name, PRO (or "none"), distributor, and a list of songs. Save it into `catalog_tracks` and `catalog_splits`.
2. You (or a VA) check each song by hand against the free public lookups: **Songview** (ASCAP/BMI), **The MLC** public search, and the **SoundExchange** unclaimed list.
3. Send a one-page report: which songs are missing from which place, what that costs, and the exact steps to fix it. Your Artie teams can draft the report from your notes.
4. Every report ends with an upgrade offer to All-Access ("we'll check every new release for you").

**Run it with 15 artists first.** Log, for each one: songs checked, gaps found, estimated dollars, time spent, and whether they paid. Use the Label OS gate as your gate: **at least 40% of artists with 5K+ monthly listeners show a fixable gap, and the median gap is $250 or more.** If that holds, automate it. If not, offer it to managers and small labels instead, since their catalogs are bigger.

**Plugs into:** the "Get Official" journey already has a `claim` step and partner click tracking (`025_official_journeys`). The Health Check is the natural next screen after it.

### 4.2 Rights fields on the catalog *(one migration, after 4.1 confirms demand)*

These are what make the catalog "sellable" and what a label acquirer would pay for. One migration (`031_catalog_rights.sql`; `030` is the Health Check table) would add:

| Add | Why |
| --- | --- |
| `iswc` on tracks, `upc` on releases | The composition ID and release ID. ISRC alone covers only the recording |
| `catalog_releases` table: status (vaulted, scheduled, live), date, territories, distributor | Release is currently loose JSON in `metadata` |
| `catalog_contributors` table: legal name, PRO, IPI, reused across tracks | Today the IPI is retyped on every split row |
| `catalog_registrations` table: one row per track per rights stream (PRO, MLC, SoundExchange, distributor) with status and date checked | This is what the Health Check fills in and what "Monitor" watches |
| `ai_disclosure` on tracks (none, assisted, fully generated) | Fully AI-generated works are generally not eligible for PRO, MLC, or SoundExchange royalties. Screen them out before anyone files |
| Split history (version rows instead of overwrites) | An audit trail for who agreed to what, and when |

### 4.3 "Every release gets registered" inside All-Access *(retention)*

Label OS's main correction to its own first draft: **recovery is a one-time win, so it can't be the subscription.** The subscription has to be the thing that happens on every release.

For Artispreneur that means a **release checklist** that runs every time a release is added: splits total 100% and are signed, ISRC/ISWC/UPC present, PRO, MLC and SoundExchange registrations marked done, EPK refreshed. Fold this into All-Access at the current $9.99 rather than creating a separate $12 "Monitor" plan. One plan is easier to sell.

### 4.4 Release-blocking split check *(small, high trust)*

A rule in the release checklist: a release can't be marked "ready" if the splits on any track don't total 100% or aren't all signed. The data is already in `catalog_splits.signature_status`. This is the clearest example of the Label OS "policy layer" and costs very little to build.

### 4.5 "Verified" EPK *(low cost, real difference)*

The research notes EPK builders are free and everywhere, and that the hackathon bot pulled **wrong listener counts and wrong images**. Artispreneur's EPK can win by showing where every number came from: a small "source + date checked" label next to each metric, and a step that asks the artist to confirm any number before the EPK goes public. Keep the EPK free. It's the hook, not the product.

### 4.6 Fix the rights-stream explanations in existing skills *(quick win)*

The research corrects a common mix-up from the hackathon: **SoundExchange collects digital performance royalties on recordings from non-interactive services (satellite, internet and cable radio). US streaming mechanicals go through The MLC, and Spotify master royalties come through the distributor.** The `royalty-readiness` skill currently says only "SoundExchange for digital royalties," which is too vague. Update it, and `register-with-pro` / `claim-tracks-with-pro`, to treat these as four separate money streams.

### 4.7 A critique step before anything public *(later, when agents act on their own)*

Label OS has a second model review a plan before anything public or binding goes out. Worth adding to ROSTR once agents send outreach or publish without the artist reviewing each draft. Not needed while the artist approves everything by hand.

---

## 5. Positioning: what the research is telling us

The research lists Artispreneur next to SymphonyOS, SongPilot, Music Mogul AI and others, and says "AI label" positioning is **saturated, avoid leading with it.**

Suggestion: keep the AI teams as the engine, but **lead the marketing with an outcome the artist can check.** For example:

> *"Find out if you're missing royalties, free. Then make sure every release gets registered, every split gets signed, and every number in your EPK is real."*

The "HubSpot for artists" redesign plan still fits underneath that. The Health Check is just a sharper front door than "AI manager."

---

## 6. What to leave out for now, and why

| Label OS idea | Why not now | When to revisit |
| --- | --- | --- |
| **Filing claims for the artist + 10–15% success fee** | Filing and collecting on someone's behalf can make you a collection agent in some places. Label OS itself budgets $50K–$80K for legal review, plus KYC and fraud controls. | After 1, with a lawyer. Until then, the artist files themselves using your checklist, or you refer them to an admin partner (Songtrust, Sentric) and track the click like Get Official already does. |
| **Admin revenue share (3–7%)** | Needs a signed partner deal and real volume to negotiate. | When you have 200+ artists through the Health Check. Start with a plain affiliate or referral link. |
| **Venue and promoter clean room ($25K–$75K pilots)** | Enterprise sales, data-privacy engineering, and legal. A funded-team project. | Year 2 or later. |
| **Booking agent taking 5–10% of the guarantee** | Taking a commission for booking shows can require a talent-agency license in some states (California and New York are the strictest). | Keep booking as **matching** from the Directory, no commission, unless a lawyer clears it. |
| **Outbound engine scraping Songview / SoundExchange** | Their terms of use may prohibit bulk automated lookups. | Do outreach by hand and in small numbers, and read each site's terms before automating anything. |
| **Spotify-API listener growth agent** | Spotify caps new apps at 5 users in development mode; extended access needs a registered business with 250K+ monthly users. | Use artist-uploaded exports and distributor CSVs instead. |
| **Content Studio, Ads, sponsorship data co-op** | Artispreneur already has teams for content; the data co-op is a trust risk. | Not needed. |
| **$1.75M–$2.5M raise and a 6-person team** | Directly against the game plan: no fundraising or hiring until 1 is reached. | After 1. The Health Check results (documented dollars found) become the fundraising proof Label OS describes. |

---

## 7. The numbers, side by side

| | Label OS (funded, 6 people) | Artispreneur game plan (solo, bootstrapped) |
| --- | --- | --- |
| Year 1 paying artists | 1,200 (base) | 5,000 |
| Year 1 B2B / label seats | 20 accounts | 400 seats |
| Year 1 ARR | about $410K (base) | $1M |
| Price, main plan | $12/mo Monitor | $9.99/mo All-Access |
| Price, B2B | $250–$1,500/mo workspace | $99/mo per seat |

Label OS, with a funded team and a sharper hook, projects **less than half** of the game plan's Year 1 ARR. That's worth taking seriously. Two things to borrow:

1. **Its funnel math.** 20,000 free accounts → 40% fit the target artist → 8% of those pay → about 640 artists, plus outbound and roster artists. Add these same steps to the monthly scorecard in the game plan so you can see which step is weak.
2. **Its no-go path.** If artists don't show real gaps, switch to managers and small labels. That's already the Label tier, so the fallback costs nothing.

All figures from the Label OS documents are their own estimates. They flag that competitor pricing and the Spotify API limits should be spot-checked before anyone relies on them.

---

## 8. Next 30 days

| # | Task | Who | Size |
| --- | --- | --- | --- |
| 1 | Settle the ownership question in section 2 | 🔑 Patrick | 30 min |
| 2 | ✅ Fix the rights-stream wording (4.6). Only `royalty-readiness` needed it; the other two were already right | Done Oct 19 | — |
| 3 | ✅ Build the free Health Check form, queue and report (4.1). See section 9 | Done Oct 19 | — |
| 4 | Run 15 artists through it by hand and log the results | 🔑 Patrick | 2–3 weeks |
| 5 | If the gate passes: migration `031_catalog_rights.sql` (4.2), then release checklist and split check (4.3, 4.4) | Engineer / Claude | 3–5 days |
| 6 | Add "source + date checked" labels to EPK metrics (4.5) | Engineer / Claude | 1 day |

🔑 = needs Patrick's decision or time with artists.

---

## 9. How to run the Health Check (built October 19, 2026)

**What's live after this branch is deployed:**

| Piece | Where |
| --- | --- |
| Free form for artists, with an instant self-check | `/royalty-check` (also in the Platform menu) |
| Your queue, lookup links, per-song findings, report and gate numbers | `/admin/royalty-checks` (button on the Operator Console) |
| Table that stores everything | `supabase/migrations/030_royalty_checks.sql` |
| The rules (self-check, report wording, gate math), with tests | `lib/royalty-check/check.ts`, `tests/royalty-check.test.ts` |

**Switch it on (🔑 Patrick, about 10 minutes):**
1. Apply migration `030_royalty_checks.sql` to production Supabase (same way as the other migrations).
2. Optional: set `OPERATOR_ALERT_EMAIL` in Vercel to get an email for each new request. The artist's confirmation email already works wherever `RESEND_API_KEY` is set.

**For each request:**
1. Open `/admin/royalty-checks`. New requests are open at the top.
2. Use the three lookup links (PRO, The MLC, SoundExchange) to search each song by title and the artist's legal name. Do this by hand; these sites limit automated searches.
3. Mark each song Found, Missing or Wrong for each place. Add a rough dollar estimate and private notes (time spent, what they said about price).
4. Read the report preview. Click **Copy report**, paste it into an email to the artist, read it once, send it, then click **Mark report sent**.
5. If they upgrade, tick **Became a paying customer**.

**The gate:** the panel at the top fills in as you go. After 15 reviewed artists with 5K+ monthly listeners it says *passed* (40%+ have a gap and the median gap is $250+) or *missed*. Passed → automate (4.2–4.4). Missed → offer it to managers and small labels.

**What it never does:** sign in to an artist's accounts, ask for passwords, or file anything for them. The report says so too.
