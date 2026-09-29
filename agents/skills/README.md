# Artispreneur Packaged Skills Catalog (`agents/skills/`)

This directory houses the **54 Packaged Skills** that power the Artispreneur platform, web desks, and external AI tools (Claude Code, ChatGPT, Cursor).

Every skill folder contains an authoritative, self-contained `SKILL.md` playbook defining:
- Deliverables produced
- Intake interview questions ("What to ask first")
- Step-by-step procedural playbook
- Guardrails and safety rules
- Output schemas (`schemas/*.schema.json`)

---

## 1. Skill Architecture & Entitlements

In the Artispreneur platform, skills operate under the **Progressive Disclosure** and **Entitlement** model:
1. **Catalog & Shop (`/services`):** Artists discover skills as packaged services.
2. **Access Model:**
   - **Subscription:** All-Access ($29/mo), Pro ($49/mo), Label ($99/mo) unlock all skills.
   - **Owned:** One-time purchase of individual skill ($19 - $49).
   - **Preview:** Every artist gets one free preview run per skill (deliverable charged at completion).
   - **Locked:** Agent provides introductory guidance and upgrade link, refusing to generate full deliverables.
3. **Downloadable Packages:** Any unlocked skill can be exported as a standalone Claude Code plugin (`.claude-plugin/plugin.json` + `skills/<slug>/SKILL.md`) for use in external IDEs and agents.

---

## 2. Master Skills Taxonomy (54 Skills)

### 🏢 1. Legal & Entity Setup (Desk: Business | Agent: `legal-business-setup-agent`)
| Skill Slug | Name | Description | Output Schema |
|---|---|---|---|
| `get-ein` | Get an EIN ($0 IRS Filing) | Walkthrough official IRS.gov application for free Employer ID Number | `schemas/project.schema.json` |
| `create-llc` | Form a State LLC | Formation checklist, Articles of Organization, Registered Agent | `schemas/project.schema.json` |
| `create-c-corp` | Incorporate a C-Corp | C-Corporation formation steps for investment-ready music tech/labels | `schemas/project.schema.json` |
| `legal-business-checklist` | Music Business Legal Audit | Full compliance checklist for artist business entities | `schemas/agent-output.schema.json` |
| `register-with-pro` | PRO Affiliation | ASCAP, BMI, or SESAC songwriter & publisher registration | `schemas/project.schema.json` |
| `register-tracks-with-pro` | Register Tracks with PRO | Batch track submission to PROs with ISWC codes | `schemas/project.schema.json` |
| `claim-tracks-with-pro` | Claim Uncredited Works | Unclaimed royalty search and retro-claim filing | `schemas/project.schema.json` |

### ⚖️ 2. Contracts & Copyright (Desk: Business / Legal | Agent: `contracts-agent`)
| Skill Slug | Name | Description | Output Schema |
|---|---|---|---|
| `create-split-sheet-agreement` | Collaboration Split Sheet | Master and composition percentage agreement with 100% validation | `schemas/agent-output.schema.json` |
| `license-music` | Music Licensing Agreement | Sync licensing agreement template for TV, film, and commercial cues | `schemas/outreach.schema.json` |
| `contract-intake` | Contract Intake & Red-Flag Audit | Plain-English translation of label, manager, and distribution contracts | `schemas/agent-output.schema.json` |

### 💰 3. Finance & Accounting (Desk: Business / Finance | Agent: `finance-manager`)
| Skill Slug | Name | Description | Output Schema |
|---|---|---|---|
| `open-business-bank-account` | Open Artist Bank Account | Checklist of required documents (EIN, Articles) for business banking | `schemas/project.schema.json` |
| `manage-business-expenses` | Music Business Expense System | Categorization of tax-deductible artist expenses and mileage logs | `schemas/agent-output.schema.json` |
| `file-business-taxes` | Artist Tax Filing Prep | Schedule C preparation guide and deductible expense audit | `schemas/project.schema.json` |
| `track-royalties-on-dsps` | DSP Royalty Audit & Tracking | Analysis of streaming statements and mechanical royalty leakage | `schemas/project.schema.json` |
| `budget-planning` | Release & Tour Budgeting | Allocating capital across recording, visuals, marketing, and emergency | `schemas/project.schema.json` |

### 📰 4. Press, Media & EPK (Desk: Press | Agent: `epk-builder`)
| Skill Slug | Name | Description | Output Schema |
|---|---|---|---|
| `create-an-epk` | EPK One-Sheet & Media Kit | Complete electronic press kit with 3 bio lengths, tracks, and rider | `schemas/project.schema.json` |
| `create-an-artist-bio` | 3-Length Artist Bio Pack | Elevator pitch (50w), short bio (150w), and long press narrative (350w) | `schemas/agent-output.schema.json` |
| `epk-build` | Multi-Format EPK Generator | Generates booking, press, and brand partnership variations | `schemas/project.schema.json` |

### 🎨 5. Brand & Creative (Desk: Business / Creative | Agent: `brand-strategist`)
| Skill Slug | Name | Description | Output Schema |
|---|---|---|---|
| `brand-positioning` | Sonic Lane & Brand Story | Crystallizes artist identity, cultural lane, and narrative pillars | `schemas/agent-output.schema.json` |
| `write-brand-guidelines` | Visual Identity Guidelines | Color palette hex codes, font pairings, lighting, and photography style | `schemas/agent-output.schema.json` |
| `create-brand-logo` | Brand Logo & Visual Mark | Concepts and layout prompts for artist logos and marks | `schemas/agent-output.schema.json` |
| `create-merch-designs` | Merch Line Art & Concepts | Apparel concepts, typography mockups, and dropship specs | `schemas/agent-output.schema.json` |
| `set-up-merch-drop-shipping` | Merch Dropshipping Setup | Printify/Printful + Shopify/Bandcamp fulfillment setup | `schemas/project.schema.json` |

### 📢 6. PR & Media Campaigns (Desk: Press / Marketing | Agent: `pr-manager`)
| Skill Slug | Name | Description | Output Schema |
|---|---|---|---|
| `pr-campaign` | Music PR Campaign Plan | 6-week press strategy, embargo dates, and release day blasts | `schemas/outreach.schema.json` |
| `media-outreach` | Press & Blog Pitch Copy | Customized pitch emails tailored to specific music journalists | `schemas/outreach.schema.json` |

### 💿 7. Release & Distribution (Desk: Release | Agent: `distribution-manager`)
| Skill Slug | Name | Description | Output Schema |
|---|---|---|---|
| `release-plan` | 4-Week Rollout Strategy | Drop-week checklist, presave activation, and momentum timeline | `schemas/project.schema.json` |
| `release-music-with-dsp` | DSP Submission Readiness | Audio format, DDEX metadata, and cover art compliance audit | `schemas/project.schema.json` |
| `set-up-dsp` | Artist Profile Optimization | Spotify for Artists, Apple Music for Artists, and Amazon Music setup | `schemas/project.schema.json` |
| `distribution-readiness` | Distributor Submission Audit | DistroKid/TuneCore/CDBaby pre-flight quality check | `schemas/project.schema.json` |
| `royalty-readiness` | Global Royalty Infrastructure | Validates PRO, SoundExchange, The MLC, and Songtrust coverage | `schemas/project.schema.json` |
| `extract-metadata-from-track` | Audio Metadata Extraction | Extracts BPM, key, ISRC, and technical tags from audio masters | `schemas/project.schema.json` |
| `upload-track-to-catalogue` | Catana Catalogue Upload | Ingests master audio and DDEX metadata into catalog database | `schemas/project.schema.json` |

### 🎤 8. Booking & Touring (Desk: Booking | Agent: `booking-manager`)
| Skill Slug | Name | Description | Output Schema |
|---|---|---|---|
| `booking-outreach` | Venue Pitch & Hold Request | Live showcase pitch letter matched to venue capacity and draw | `schemas/outreach.schema.json` |
| `playlist-pitching` | Playlist Curator Outreach | Targeted pitches for independent and user-generated playlist curators | `schemas/outreach.schema.json` |
| `playlist-outreach` | Verified Playlist Matching | Queries 41k directory for active curator contacts | `schemas/outreach.schema.json` |
| `add-music-to-collaborative-playlist` | Collaborative Playlist Funnel | Fan engagement growth using collaborative DSP playlist hubs | `schemas/agent-output.schema.json` |

### 📱 9. Content & Social Media (Desk: Content | Agent: `content-producer`)
| Skill Slug | Name | Description | Output Schema |
|---|---|---|---|
| `content-calendar` | 30-Day Social Content Calendar | Daily posting matrix across TikTok, Reels, and YouTube Shorts | `schemas/project.schema.json` |
| `create-content-calendar` | Multi-Platform Calendar Matrix | Pillar-based scheduling with asset requirement breakdowns | `schemas/project.schema.json` |
| `generate-social-media-content` | Caption & Hook Generator | 3-second hook scripts and high-retention caption formulas | `schemas/agent-output.schema.json` |
| `write-music-video-treatment` | Music Video Visual Treatment | Scene-by-scene shot list, lighting notes, and narrative treatment | `schemas/project.schema.json` |
| `create-lyric-video` | Lyric Video Storyboard | Typography animation cue sheet and visual pacing storyboard | `schemas/project.schema.json` |
| `transcribe-lyrics` | Accurate Lyric Transcription | Phonetic and formatted lyric sheets for Apple Music and Genius | `schemas/agent-output.schema.json` |
| `upload-music-video-to-youtube` | YouTube Release Optimization | SEO descriptions, timestamps, metadata, and end-screen tags | `schemas/project.schema.json` |
| `analyze-social-media-engagement` | Social Audience Audit | Conversion rate analysis from social impressions to DSP streams | `schemas/agent-output.schema.json` |

### 🧭 10. Career Strategy & Meta (Desk: Main | Agent: `career-strategist` / `orchestrator`)
| Skill Slug | Name | Description | Output Schema |
|---|---|---|---|
| `weekly-win-plan` | Weekly Win Action Plan | 1-3 high-leverage milestones with concrete deadlines | `schemas/agent-output.schema.json` |
| `artist-goals` | 30/60/90-Day Career Roadmap | Milestone mapping from emerging artist to sustainable touring business | `schemas/agent-output.schema.json` |
| `artist-profile` | Artist Context Blueprint | Comprehensive profile synthesis (genre, audience, catalog, goals) | `schemas/agent-output.schema.json` |
| `write-a-business-plan` | Music Business Plan | Full business plan for grants, investors, and loan applications | `schemas/project.schema.json` |
| `knowledge-ingestion` | Career Asset Ingestion | Ingests existing lyrics, press clippings, and bio files into context | `schemas/agent-output.schema.json` |
| `directory-search` | Industry Directory Query | Programmatic interface to query 41k verified contact records | `schemas/outreach.schema.json` |
| `build-an-agent` | Custom Sub-Agent Builder | Synthesizes a new specialist desk with customized instructions | `schemas/project.schema.json` |
| `build-a-skill` | Custom Skill Authoring | Packages a new repeatable artist workflow into a `SKILL.md` bundle | `schemas/project.schema.json` |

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
