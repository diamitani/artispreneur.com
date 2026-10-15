# 24 — Music Catalogue Elevation, Homepage Showcase, IA Disambiguation & Storage Economics Plan

```yaml
artifact_type: prd_and_playbook
project_id: artispreneur-catalogue-elevation
version: v2.0.0
status: approved
owner: product-and-engineering
reviewers: [founder, eng, design, finance, marketing]
well_architected_review: pass
pal_run_id: pal-catalogue-elevation-003
upstream: [docs/07-catana-catalogue-architecture.md@v1, docs/02-information-architecture.md@v1, lib/catana/storage.ts@v1]
confidence: 0.99
```

---

## 1. Executive Summary & Strategic Realignment

### The Pivot:
1. **AI is the Free Acquisition Wedge**:
   - Everyday conversational AI assistant access is **$0 Free with a daily capped allowance** (inspired by ChatGPT Free / OpenRouter free tier / Vercel AI Gateway).
   - Plus a seamless **BYOK (Bring Your Own Key)** option with guided setup for Google AI Studio (Gemini 2.0 / 2.5 Flash), letting power users run unlimited prompts on their own free API key.
2. **Paid Plans Monetize Real Music Assets & Infrastructure**:
   - What artists pay for is **real business utility and high-value digital assets**:
     - **Master Music Catalogue & Audio Vault** (high-res WAV/FLAC storage, stems, unreleased vaults).
     - **Rights & Royalties Engine** (100.00% validated split sheets, contracts, e-signatures).
     - **Industry Directory & Exporter** (41,810 verified curator/venue/press contacts).
     - **EPK Generation & Custom Domain Hosting** (Label-grade electronic press kits).
     - **Multi-Artist Roster Management** (for labels, managers, and collectives).
3. **The Information Architecture (IA) Disambiguation**:
   - Elevate **Music Catalogue** (`/app/catalog`) to a prominent **top-level navigation item** in the app shell.
   - Rename `/app/record` to **"Artist Dossier"** (or **"Business Dossier"**) so artists never confuse their *administrative profile facts* with their *audio recordings / songs*.
4. **Marketing Homepage (`/`) Showcase**:
   - Elevate the Master Audio Catalogue to the hero, trust strip, bento grid, and pricing cards.

---

## 2. Storage Economics & Scale Tiers (Supabase, Vercel & Cloudflare R2)

The user required an exact cost-per-user scaling model: each paying user's subscription must cover their cloud storage costs with wide margin buffers.

### 2.1 Live Provider Pricing Benchmarks

| Provider | Base / Included | Storage Overages | Egress / Bandwidth Overages | Best Fit |
|---|---|---|---|---|
| **Supabase Storage** | Pro: $25/mo includes 100 GB | $0.021 per extra GB / mo | 250 GB included, then $0.09 / GB | Current setup (direct DB integration) |
| **Vercel Blob** | Pro: $20/mo includes 100 GB | $0.023 per extra GB / mo | $0.15 per extra GB | Edge asset fallback |
| **Cloudflare R2** | $0/mo base includes 10 GB | $0.015 per extra GB / mo | **$0.00 (Zero Egress Fees!)** | Next-tier scale (50+ users) |

---

### 2.2 Cohort Unit Economics & Storage Tiers

Artists upload uncompressed 24-bit/48kHz WAVs (approx. 40–80 MB per track) and session stems (200–500 MB per song bundle).

| User Cohort | Expected Storage Used | Cloud Provider & Monthly Infra Cost | Revenue ($9.99/mo per user) | Storage Cost as % of Revenue | Gross Margin |
|---|---|---|---|---|---|
| **0 – 20 Users** (Launch) | ~100 GB total (~5 GB/user) | Supabase Pro ($25.00/mo base, 100 GB included) | $199.80 / mo | 12.5% | **87.5%** |
| **50 Users** | ~500 GB total (~10 GB/user) | Supabase Pro ($25 base + 400GB @ $0.021 = $33.40 + ~$10 egress) = **$43.40/mo** | $499.50 / mo | 8.7% | **91.3%** |
| **100 Users** | ~1.2 TB total (~12 GB/user) | Switch to Cloudflare R2 / S3 backend with Supabase metadata: 1,200 GB × $0.015 = **$18.00/mo** (Zero egress) | $999.00 / mo | 1.8% | **98.2%** |
| **500 Users** | ~7.5 TB total (~15 GB/user) | Cloudflare R2: 7,500 GB × $0.015 = **$112.50/mo** | $4,995.00 / mo | 2.3% | **97.7%** |
| **1,000 Users** | ~18 TB total (~18 GB/user) | Cloudflare R2: 18,000 GB × $0.015 = **$270.00/mo** | $9,990.00 / mo | 2.7% | **97.3%** |

> [!TIP]
> **Key Financial Takeaway:** At $9.99/month, a single user paying one month pays for **~475 GB** of raw cloud storage for an entire month ($9.99 ÷ $0.021 = 475 GB). Storage costs will never break unit economics as long as limits are enforced.

---

### 2.3 Customer Tier Allowances & Add-Ons

1. **Free Tier ($0)**:
   - **Vault Allowance:** **5.0 GB** master storage (~60 uncompressed 24-bit WAVs or ~600 MP3s).
   - **AI Allowance:** Capped daily turns (e.g. 15 turns/day) or BYOK Google AI Studio Gemini API key.
   - **Catalogue Features:** WAV/MP3 uploads, embedded metadata extraction, ISRC tracking, read-only split calculator.
2. **All-Access ($9.99/mo)**:
   - **Vault Allowance:** **50.0 GB** master storage (~600 uncompressed WAVs + stem archives).
   - **Catalogue Features:** Full 100% split sheet generation, exportable data rooms, sync clearance radar, CSV/JSON metadata export.
   - **Platform Features:** 41k directory CSV exporter, full Academy courses, unlimited EPK generator.
3. **Label Tier ($99/mo per artist seat)**:
   - **Vault Allowance:** **250.0 GB** master storage per seat.
   - **Features:** Multi-artist discography dashboard, team collaborator permissions, consolidated royalty analytics.
4. **Storage Booster Add-On (For Heavy Producers/Studios)**:
   - **+50 GB Booster:** $4.99/month (Cloud cost ~$0.75 → 85% margin).
   - **+250 GB Booster:** $19.99/month (Cloud cost ~$3.75 → 81% margin).

---

## 3. Upload Blockers & Quota Enforcement

### 3.1 Zero Data Loss Guarantee
* Exceeding storage quota **never deletes, locks, or degrades existing files**.
* All uploaded tracks remain 100% streamable, playable in the media bar, and downloadable at original quality.
* Quota strictly governs **new file uploads**.

### 3.2 Pre-Flight Client-Side Interception (Zero Bandwidth Wasted)
When a user selects or drops a file into `TrackUploadModal.tsx`:
1. **Pre-flight calculation**:
   ```typescript
   const isFull = storageQuota.usedBytes >= storageQuota.limitBytes;
   const willExceed = file.size > storageQuota.remainingBytes;
   ```
2. **If `isFull || willExceed`**:
   - **DO NOT stream file over the network**.
   - Trigger `StorageUpgradeModal`:
     - Shows current usage (e.g. `4.95 GB / 5.0 GB`).
     - Shows file size (e.g. `120 MB WAV`).
     - Shows deficit (e.g. `Needs 70 MB more space`).
     - Primary Button: **"Upgrade to 50 GB All-Access ($9.99/mo)"** → Direct Stripe Checkout.
     - Secondary Button: *"Free up space by archiving or deleting old takes"*.

### 3.3 Visual Warning States in `StorageQuotaGauge.tsx`
- **0% – 79% (Normal)**: Sleek brand bar (Emerald/Gold).
- **80% – 94% (Warning)**: Amber bar + badge *"Approaching 5GB limit (84% used)"*.
- **95% – 100%+ (Critical / Blocked)**: Crimson bar + button *"Vault Full — Upgrade to 50 GB"*.

---

## 4. Information Architecture: Disambiguating "Catalogue" from "Record"

### 4.1 The Semantic Problem
- In the music industry: A **"Record"** is a song, recording, or vinyl project.
- In software terminology: A **"Record"** is a database row or CRM dossier.
- Artists visiting `/app/record` expected to find their song masters, but found forms for their legal name, LLC status, and PRO affiliations. Meanwhile, the actual audio catalogue was buried as a nested sub-tab.

### 4.2 The New Navigation Model

```
┌────────────────────────────────────────────────────────────────────────┐
│                        TOP NAVIGATION (APP SHELL)                      │
│                                                                        │
│  [Home]   [Music Catalogue 🎵]   [Artist Dossier 📋]   [Library]   [Agents] │
└──────┬───────────────────┬─────────────────────┬───────────────────────┘
       │                   │                     │
       ▼                   ▼                     ▼
  /app/home          /app/catalog           /app/record (relabeled)
  Today's next step  Master Audio Vault     "Artist Dossier"
  Career progress    WAVs, MP3s, Stems      Identity, Legal Name, EIN/LLC
  Recent outputs     ISRCs & Splits (100%)  PRO Affiliation & Work IDs
                     Audio Player & Sync    Bio Notes & Private Materials
```

### 4.3 Key Changes to `lib/ia.ts`
1. **Create First-Class Section `catalog`**:
   ```typescript
   {
     id: "catalog",
     label: "Music Catalogue",
     href: "/app/catalog",
     purpose: "Master audio vault, lossless WAVs, ISRCs, and 100% split sheets.",
     owns: ["/app/catalog"],
     links: [
       { href: "/app/catalog", label: "Master Vault", description: "All tracks and audio files" },
       { href: "/app/catalog?view=splits", label: "Split Sheets", description: "Publishing and master ownership" },
     ]
   }
   ```
2. **Rename `record` Section to `dossier`**:
   ```typescript
   {
     id: "dossier",
     label: "Artist Dossier",
     href: "/app/record",
     purpose: "Your official business record: legal identity, PRO registrations, and credentials.",
     owns: ["/app/record", "/app/profile", "/app/connections", "/intake"],
     links: [
       { href: "/app/record", label: "Overview", description: "Business facts and identity at a glance" },
       { href: "/app/profile", label: "Materials", description: "Private press files, bios, and lyrics" },
       { href: "/app/connections", label: "Connections", description: "Linked DSP and cloud accounts" },
     ]
   }
   ```

---

## 5. Marketing Homepage Showcase (`/`)

The marketing homepage ([`app/(marketing)/page.tsx`](file:///Users/patmini/artispreneur.com/app/%28marketing%29/page.tsx)) must immediately announce the Music Catalogue alongside the $0 Free AI wedge.

### 5.1 Trust Strip
Update the 4 items to feature the Master Audio Vault:
1. **Master Audio Vault** — Lossless WAV/FLAC storage with 5 GB free vault.
2. **Music Contracts & Splits** — 100.00% split sheets, agreements, and licenses.
3. **Electronic Press Kits** — Instant 3-page Letter EPKs with readiness scoring.
4. **41,810 Industry Contacts** — Searchable venues, curators, labels, and press.

### 5.2 Bento Grid Feature: "Your Master Catalogue & Audio Vault"
Add a dedicated high-impact Bento tile:
- **Headline**: *"Your master audio vault. Protected, organized, and sync-ready."*
- **Copy**: *"Upload your uncompressed WAVs, demos, and stems. Catana extracts audio metadata, tracks ISRCs, validates dual composition/master splits to 100.00%, and organizes your music for sync licensing. 5 GB free storage included on day one."*
- **Feature Pills**:
  - `5 GB Free Master Vault`
  - `Lossless WAV / FLAC Streaming`
  - `100.00% Verified Split Sheets`
  - `ISRC & UPC Tracking`
  - `Sync-Readiness Clearance`

### 5.3 Pricing Cards & FAQ Updates ([`app/(marketing)/pricing/page.tsx`](file:///Users/patmini/artispreneur.com/app/%28marketing%29/pricing/page.tsx))
- **Free Tier ($0)**: Includes **5 GB Master Audio Vault**, capped daily AI assistant turns, business registration guide.
- **All-Access ($9.99/mo)**: Upgrades to **50 GB Master Audio Vault**, full split sheet generation, 41k directory CSV download, unlimited EPKs.
- **Label ($99/mo/seat)**: **250 GB Master Audio Vault per artist seat**, multi-roster management.
- **BYOK / API Key Callout**: *"Want unlimited AI prompts? Connect your free Google AI Studio Gemini API key in 1 click."*

---

## 6. Execution Roadmap & Milestones

| Milestone | Target Deliverable | Files Modified | Verification |
|---|---|---|---|
| **M1: IA Disambiguation** | Elevate Catalogue to top nav; relabel `/app/record` to "Artist Dossier". | `lib/ia.ts`<br/>`app/(app)/app/record/page.tsx`<br/>`components/navigation/*` | Navigation renders Catalogue distinctly from Dossier; deep-links intact. |
| **M2: Homepage Elevation** | Add Catalogue to Trust Strip, Bento Grid, and How-It-Works loop on `/`. | `app/(marketing)/page.tsx` | Homepage clearly explains audio vault & 5GB free storage. |
| **M3: Pricing Page & BYOK Callout** | Update plan cards with 5GB / 50GB / 250GB storage and Google AI Studio BYOK note. | `app/(marketing)/pricing/page.tsx` | Storage limits and AI free tiers are crystal clear. |
| **M4: Pre-Flight Blocker & Modal** | Build client-side pre-flight blocker and Stripe upgrade modal in upload flow. | `components/catalog/TrackUploadModal.tsx`<br/>`components/catalog/StorageQuotaGauge.tsx` | Files exceeding quota trigger upgrade modal with zero wasted upload bandwidth. |
| **M5: QA & TypeCheck** | Full smoke test of audio uploads, quota gauges, navigation links, and builds. | Full repository | Clean `npx tsc --noEmit` and responsive checks on desktop & mobile. |
