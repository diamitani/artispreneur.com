# Artispreneur Source Index

Maps the artist's original Artispreneur documents to the agents/skills that
should use them as grounding. When a skill cites one of these, treat it as
the source of truth over general model knowledge.

| Source document | Used by | Reference file |
|---|---|---|
| PR Email Campaign Template.docx | pr-manager (pr-campaign) | references/pr/pr-email-campaign-template.md |
| PR Intro Email Template.docx / v1 | pr-manager, outreach-manager (media-outreach) | references/pr/pr-intro-email-template.md |
| How To Copyright Your Music.docx | legal-business-setup-agent, distribution-manager | references/rights-and-business/how-to-copyright-your-music.md |
| How To License Your Music.docx | legal-business-setup-agent, distribution-manager | references/rights-and-business/how-to-license-your-music.md |
| How To Register with a P.R.O..docx | legal-business-setup-agent (royalty-readiness) | references/rights-and-business/how-to-register-with-a-pro.md |
| How To Incorporate Your Brand.docx | legal-business-setup-agent | references/rights-and-business/how-to-incorporate-your-brand.md |
| The Artispreneur Guide to Music Streaming.docx | distribution-manager | references/rights-and-business/music-streaming-guide.md |
| Master Music Label Operating Structure (built from 128 scraped sources) | orchestrator, legal-business-setup-agent, contracts-agent, finance-manager, distribution-manager, pr-manager, outreach-manager | references/label-operations/master-music-label-operating-structure.md (source table: references/label-operations/label-operating-resources.csv) |
| MUSIC BLOGS / MAGAZINES / PODCASTS / VENUES CSVs | outreach-manager, booking-manager (directory-search) | references/directory-schema.md (import target, not raw dump) |

## Not yet ingested (add in a later pass)
- Course content on "how to set up a PRO etc." beyond the four guides above
  — confirm which additional course docs (Academy content) should be split
  into their own skill references.
- Contract templates — confirm which specific templates exist so
  `contract-intake` can point to real files instead of generic categories.
