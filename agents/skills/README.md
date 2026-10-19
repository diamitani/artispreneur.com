# Artispreneur Packaged Skills Catalog (`agents/skills/`)

This directory holds the playbooks behind the **48 Artist Shop skills** that power the Artispreneur platform, the web teams (desks) and external AI tools (Claude Code, ChatGPT, Cursor). `lib/products.ts` is the source of truth for the list; this file mirrors it.

Every skill folder contains a self-contained `SKILL.md` playbook and a `manifest.json` defining:
- Deliverables produced
- Intake questions ("What to ask first")
- Step-by-step procedure
- Guardrails and safety rules
- Output schema (`schemas/*.schema.json`)

---

## 1. How skills are accessed

1. **Catalog & Shop (`/services`):** artists find skills as packaged services.
2. **Running a skill:** every Artist Shop skill is free to run for signed-in members. All-Access ($9.99/month) adds all team agents and the full Academy; Label ($99/month per artist seat) adds the roster dashboard and team seats. Prices live in `lib/products.ts`.
3. **Downloadable packages:** any skill can be taken into another AI tool as a standalone Claude Code plugin (`.claude-plugin/plugin.json` + `skills/<slug>/SKILL.md`). Download prices live in `lib/downloads/catalog.ts`.

---

## 2. Skills by group (48)

Team = the app desk that runs the skill (`lib/desks/config.ts`).


### Career (3)

| Skill slug | Name | What it does | Team |
|---|---|---|---|
| `artist-profile` | Artist Profile | Your artist record, set up once — every agent and skill reads from it. | Home Base |
| `artist-goals` | Goal Setting | Turn "I want to blow up" into 1–3 dated goals you can actually hit. | Home Base |
| `weekly-win-plan` | Weekly Win Plan | Your top 3 moves this week, ranked by what actually moves the needle. | Home Base |

### Studio (5)

| Skill slug | Name | What it does | Team |
|---|---|---|---|
| `create-an-epk` | EPK Builder | A press kit built for the person reading it — booker, press, brand, or festival. | Press |
| `create-an-artist-bio` | Artist Bio Writer | One story, told at every length you'll ever need. | Press |
| `create-brand-logo` | Brand Logo | A logo brief a designer (or Canva) can execute on day one. | Business |
| `write-brand-guidelines` | Brand Guidelines | Your brand bible: voice, visuals, and rules everyone follows. | Business |
| `brand-positioning` | Brand Positioning | The one true thing about you that no other artist in your genre can say. | Content |

### Legal entity (4)

| Skill slug | Name | What it does | Team |
|---|---|---|---|
| `get-ein` | EIN Registration | Your federal tax ID — free from the IRS, done step by step. | Business |
| `create-llc` | LLC Formation | Separate your music money from your personal money. | Business |
| `create-c-corp` | C-Corp Formation | Incorporate for investors, a label, or scale — with eyes open. | Business |
| `legal-business-checklist` | Business Setup Checklist | The business basics — entity, copyright, licensing, PRO — in the right order. | Business |

### Contracts (3)

| Skill slug | Name | What it does | Team |
|---|---|---|---|
| `create-split-sheet-agreement` | Split Sheet Agreement | Everyone's share, in writing, before the song blows up. | Business |
| `license-music` | Music Licensing Brief | Pitch-ready sync briefs and licensing basics, in plain English. | Business |
| `contract-intake` | Contract Explainer | Understand any music contract in plain English before you sign. | Business |

### Finance (6)

| Skill slug | Name | What it does | Team |
|---|---|---|---|
| `open-business-bank-account` | Business Bank Account | Walk into the bank (or app) with everything they'll ask for. | Business |
| `manage-business-expenses` | Expense Manager | Know where every dollar goes — and keep the receipts that save you taxes. | Business |
| `file-business-taxes` | Business Tax Filing | Get organized for tax season instead of panicking through it. | Business |
| `track-royalties-on-dsps` | Royalty Tracker | Every royalty stream in one tracker, so nothing slips through. | Release |
| `write-a-business-plan` | Business Plan | A real plan with real numbers — for you, a partner, or a lender. | Home Base |
| `budget-planning` | Budget & Runway | A plain-language budget and runway for your release, tour, or year. | Business |

### Publishing & PRO (4)

| Skill slug | Name | What it does | Team |
|---|---|---|---|
| `register-with-pro` | PRO Registration | Join ASCAP, BMI, or SESAC the right way — writer and publisher. | Release |
| `register-tracks-with-pro` | Track Registration | Register every song so royalties can actually find you. | Release |
| `claim-tracks-with-pro` | Unclaimed Royalties | Find and claim royalties already owed to you. | Release |
| `royalty-readiness` | Royalty Readiness | Make sure every royalty stream you're owed has somewhere to land. | Business |

### Release & DSP (3)

| Skill slug | Name | What it does | Team |
|---|---|---|---|
| `set-up-dsp` | DSP Setup | Claim and polish your artist profiles on every streaming service. | Release |
| `release-music-with-dsp` | Release Engine | A release plan that works backward from drop day. | Release |
| `distribution-readiness` | Distribution Readiness | Everything checked before you upload — and the right distributor for you. | Release |

### Catalogue (3)

| Skill slug | Name | What it does | Team |
|---|---|---|---|
| `extract-metadata-from-track` | Metadata Extractor | Clean, complete metadata for every track in your catalog. | Release |
| `transcribe-lyrics` | Lyric Transcriber | Clean, formatted lyrics ready for DSPs, videos, and liner notes. | Content |
| `upload-track-to-catalogue` | Catalog Upload | Every track logged once, reused by every other skill. | Release |

### Content & marketing (6)

| Skill slug | Name | What it does | Team |
|---|---|---|---|
| `create-content-calendar` | Content Calendar | A posting plan you can actually keep up with. | Content |
| `generate-social-media-content` | Social Content Pack | Platform-native posts in your voice, ready to publish. | Content |
| `create-lyric-video` | Lyric Video | A kinetic lyric video, rendered to MP4 — no editor needed. | Content |
| `write-music-video-treatment` | Video Treatment | A shoot-ready treatment a director or friend-with-a-camera can run with. | Content |
| `upload-music-video-to-youtube` | YouTube Upload | Everything ready to upload your video to YouTube. | Content |
| `analyze-social-media-engagement` | Engagement Audit | See what's working, what's not, and what to post next. | Content |

### Merch (2)

| Skill slug | Name | What it does | Team |
|---|---|---|---|
| `create-merch-designs` | Merch Designs | Merch your fans actually want to wear. | Content |
| `set-up-merch-drop-shipping` | Merch Fulfillment | Print-on-demand merch with zero inventory risk. | Business |

### Outreach (6)

| Skill slug | Name | What it does | Team |
|---|---|---|---|
| `add-music-to-collaborative-playlist` | Playlist Pitching | Real playlist curators, honest pitches, no pay-for-play. | Booking |
| `pr-campaign` | PR Campaign | A 5-email press sequence built around one real, newsworthy hook. | Press |
| `media-outreach` | Media Pitching | Personal pitch emails for every journalist and blog on your list. | Outreach |
| `playlist-outreach` | Playlist Curator Pitching | Short, curator-friendly pitches matched to playlists in your genre. | Outreach |
| `booking-outreach` | Booking Outreach | Venue and promoter outreach for the cities and dates you want. | Outreach |
| `directory-search` | Industry Contact Finder | Find the right blogs, playlists, radio, podcasts, press and venues for your genre. | Booking |

### Build your own (3)

| Skill slug | Name | What it does | Team |
|---|---|---|---|
| `knowledge-ingestion` | Teach Your Agent | Teach your agent: turn your bios, contracts and past EPKs into facts it remembers. | Home Base |
| `build-an-agent` | Build an Agent | Spin up your own sub-agent for a project — with its own skills and memory. | Home Base |
| `build-a-skill` | Build a Skill | Turn your workflow into a skill you can reuse, share, or sell. | Home Base |

### Aliases (not separate skills)

Three older folders in this directory duplicate a Shop skill. The app resolves them to the Shop skill through `SKILL_ALIASES` in `lib/skills/packages-extended.ts` and `MARKETING_SLUG_MAP` in `lib/products.ts`.

| Folder | Resolves to |
|---|---|
| `epk-build` | `create-an-epk` |
| `content-calendar` | `create-content-calendar` |
| `release-plan` | `release-music-with-dsp` |

---


## 3. How to Use Skills in Code & Agents

### Programmatic Invocation (TypeScript)
```typescript
import { executeArtieTurn } from "@/agents/langchain/orchestrator";

const response = await executeArtieTurn({
  userPrompt: "Build my 30-day content calendar for my single dropping next month",
  artistContext: {
    stageName: "Jay Rivers",
    genre: "Indie R&B",
    careerStage: "developing",
  },
});

console.log(response.agentName); // "Content Producer"
console.log(response.deliverablesProduced); // ["Content Producer Deliverable: Customized strategy for Jay Rivers"]
console.log(response.nextAction); // { action: "Record 3 TikTok video hooks from calendar", desk: "content", deadlineDays: 2 }
```
