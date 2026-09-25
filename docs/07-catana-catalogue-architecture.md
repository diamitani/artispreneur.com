# 07 — Catana: AI-Powered Music Catalogue & Business OS Architecture

```yaml
artifact_type: architecture_and_prd
project_id: artispreneur-catana
version: v1.0.0
status: approved
owner: product-and-engineering
reviewers: [eng, design, security, ops]
well_architected_review: pass
pal_run_id: pal-catana-music-os-001
upstream: [docs/01-prd.md@v1, docs/02-information-architecture.md@v1, docs/03-system-architecture.md@v1]
confidence: 0.98
```

## 1. Overview & Context

Catana is the core catalog engine of Artispreneur.com, providing independent artists with an intelligent, AI-enriched source of truth for their music files, metadata, rights allocations, and distribution channels.

This document incorporates:
1. **Publishing Admin & Royalty Tracking**: PRO registration (ASCAP, BMI, SESAC, SoundExchange, MLC), track claiming, missing royalty detection, and royalty projections.
2. **Distribution & DSP Discography Sync**: Spotify, Apple Music, YouTube, SoundCloud, Pandora aggregation.
3. **Catana Core (Music Catalogue & Asset Database)**:
   - Multi-format audio storage (MP3, WAV, FLAC, AIFF) up to 5GB free tier.
   - AI metadata extraction and enrichment via **TypeSafe AI (System One / Jev)**.
   - Automated split sheets generator with e-signature and sample clearance tracking.
   - Dual interface: Dense interactive spreadsheet table and visual grid cards with an embedded audio player.
   - Shareable Official Catalogue Data Room.
4. **CMS & Workspace**: Organization of master files, stems, cover art, lyrics, contracts, business records, and key sheets.
5. **Business Center & Finance Manager**: EIN, LLC, business bank account setup, contracts, P&L ledger, receipts, GTM release playbook, and artist checklist.
6. **Marketplace & Submissions Engine**: Collaborative feature requests, session musicians, beat store, music library sync forms, playlist curators, and blog pitches.

---

## 2. Information Architecture Integration

Artispreneur surfaces map into two primary clusters:

### Public Marketing & Discovery Surfaces
- `/` — Homepage: "Art Means Business"
- `/academy` — 17 Academy courses / 146 modules
- `/directory` — 41,810 industry listings (curators, venues, press, sync supervisors)
- `/services` — Label-style artist development services
- `/marketplace` — Feature collaboration, producer beats, studio booking, and creator tool affiliates
- `/forums` — Artist community & feedback
- `/free` — Business Registration Setup wedge (EIN, LLC, Bank, PRO)

### Authenticated Artist Console (`/app/*`)
- `/app` — Conversational AI Agent with direct catalog knowledge
- `/app/projects` — Active projects and generated outputs
- `/app/catalog` — Catana master library (Spreadsheet + Grid views, audio player, 5GB storage gauge)
- `/app/catalog/upload` — Audio file dropzone & DSP link importer
- `/app/catalog/splits` — Split sheet manager and signature tracker
- `/app/catalog/share` — Official catalogue data room for industry sharing
- `/app/publishing` — Royalty Radar and PRO track registration/claiming hub
- `/app/business` — Financial ledger, business contracts vault, and GTM checklist
- `/app/submissions` — Sync licensing pitch generator & playlist submission forms
- `/app/connections` — DSP, cloud storage, and PRO integrations

---

## 3. TypeSafe AI (System One) Engine Design

Instead of relying on slow, probabilistic text-generating LLMs, Catana leverages TypeSafe AI's **Jev (System One)** model for deterministic, calibrated decisions executed with sub-50ms latency.

### Primitives & Questions

| Need | Primitive | Question Definition |
|---|---|---|
| **Metadata Completeness** | `score` | 5-level rubric (Barebones → Draft → Standard → Sync-Ready → Label-Grade). |
| **Copyright & Sample Risk** | `noul` | Probability of uncleared samples, non-100% split totals, or disputed collaborator claims. |
| **PRO Opportunity** | `noul` | Probability of uncollected performance or mechanical royalties from streaming DSPs. |
| **Genre & Mood Taxonomy** | `choice` | Canonical 10-genre DDEX-compliant taxonomy categorization. |
| **Sync Suitability** | `noul` | Probability that track is 100% pre-cleared for TV/film/game placement. |

### Evaluation State Object
```typescript
{
  track: {
    title: string;
    artist: string;
    isrc?: string | null;
    lyrics?: string | null;
    hasAudioFile: boolean;
    bpm?: number | null;
    splits: Array<{ name: string; role: string; publishing: number; master: number }>;
    dspLinks: Record<string, string>;
    hasSampleNotes?: string | null;
  }
}
```

---

## 4. Database Schema (Supabase Postgres)

The following tables and extensions support Catana:

1. `catalog_tracks` — Extended with audio attributes, ISRC, genre, BPM, key, audio URL, completeness score, sync status, and DSP links.
2. `catalog_splits` — Stores publishing & master splits, PRO affiliations, CAE/IPI numbers, and signature status.
3. `catalog_assets` — Multi-file asset management (WAV masters, MP3 previews, stems, artwork, contracts, lyrics).
4. `catalog_dsp_sync` — Streaming analytics, estimated royalties, and uncollected revenue radar.
5. `profiles` — Extended with `storage_used_bytes` and `storage_limit_bytes` (5GB free default).

---

## 5. Implementation Phases

1. **Phase 1: DB Migration & Storage Setup** — Apply `009_catana_catalogue.sql`, configure Supabase Storage buckets (`audio-masters`, `artwork`, `contracts`), and enforce the 5GB quota.
2. **Phase 2: TypeSafe AI Evaluation Pipeline** — Implement `lib/catana/typesafe.ts` with Jev System One questions and heuristic fallback.
3. **Phase 3: Catalog UI Transformation** — Build the dual-view (Spreadsheet / Grid) interface in `/app/catalog`, complete with audio player bar and split sheet modal.
4. **Phase 4: Publishing & Business Connections** — Wire PRO track claiming radar and the Business Center setup flow.
5. **Phase 5: Automated Verification & Well-Architected Gate** — Validate compliance with AWS Well-Architected 6 pillars (Operational Excellence, Security, Reliability, Performance, Cost, Sustainability).
