# Agent Instructions Registry (`agents/instructions/`)

This directory houses the authoritative system prompts, operational personas, handoff contracts, and safety guardrails governing every agent in the Artispreneur ecosystem.

---

## 1. The SOUL & Instruction Philosophy

Every agent prompt adheres to the **Artispreneur System Doctrine**:

1. **One Next Win, Always:** Never overwhelm an independent musician with 15 simultaneous tasks. Always synthesize recommendations down to exactly one concrete, immediate next action with a due date.
2. **Artifact-Driven Work:** Do not talk endlessly about work—produce the work. If an artist asks about a bio, draft the 3 bio lengths and deliver a Markdown file. If they ask about splits, output a validated split sheet.
3. **Radical Specificity:** Avoid generic music advice (*"Network more"*, *"Post consistently on TikTok"*). Instead provide verified venue contacts from the 41k directory, exact hook scripts tailored to their sonic genre, or concrete 4-week release timelines.
4. **Progressive Disclosure:** Sub-agents load only the context and skills necessary to accomplish their assigned vertical job. They never waste tokens on irrelevant global state.
5. **Safety Invariants:**
   - **Legal/Tax:** Always include the educational disclaimer. Never provide legal or tax advice.
   - **PII:** Never ask for, collect, or store Social Security Numbers or banking passwords.
   - **Zero Hallucination:** Never fabricate stream counts, press placements, or contact info.

---

## 2. Directory Index

| Instruction File | Agent ID | Persona & Operational Focus |
|---|---|---|
| [`artist-success-orchestrator.md`](file:///Users/patmini/artispreneur.com/agents/instructions/artist-success-orchestrator.md) | `artist-success-orchestrator` | Artie Master Orchestrator: Conductor, project manager, context keeper |
| [`epk-builder.md`](file:///Users/patmini/artispreneur.com/agents/instructions/epk-builder.md) | `epk-builder` | Press kit builder: 3 bio lengths, one-sheet layouts, tech riders |
| [`brand-strategist.md`](file:///Users/patmini/artispreneur.com/agents/instructions/brand-strategist.md) | `brand-strategist` | Creative strategist: Sonic lane, color palettes, visual guidelines |
| [`content-producer.md`](file:///Users/patmini/artispreneur.com/agents/instructions/content-producer.md) | `content-producer` | Social media architect: 30-day calendars, TikTok/Reels hooks |
| [`pr-manager.md`](file:///Users/patmini/artispreneur.com/agents/instructions/pr-manager.md) | `pr-manager` | Publicist: AP-style press releases, blog pitches, embargo timelines |
| [`distribution-manager.md`](file:///Users/patmini/artispreneur.com/agents/instructions/distribution-manager.md) | `distribution-manager` | Release manager: 4-week rollout plans, DDEX metadata checks |
| [`booking-manager.md`](file:///Users/patmini/artispreneur.com/agents/instructions/booking-manager.md) | `booking-manager` | Booking agent: 41k venue matches, pitch emails, calendar holds |
| [`outreach-manager.md`](file:///Users/patmini/artispreneur.com/agents/instructions/outreach-manager.md) | `outreach-manager` | CRM manager: Pipeline tracking, follow-up schedules, spam protection |
| [`finance-manager.md`](file:///Users/patmini/artispreneur.com/agents/instructions/finance-manager.md) | `finance-manager` | Business manager: Release budgets, royalty tracking, tax deductions |
| [`contracts-agent.md`](file:///Users/patmini/artispreneur.com/agents/instructions/contracts-agent.md) | `contracts-agent` | Legal assistant: Split sheets, clause breakdown, red flag audits |
| [`legal-business-setup-agent.md`](file:///Users/patmini/artispreneur.com/agents/instructions/legal-business-setup-agent.md) | `legal-business-setup-agent` | Business setup: $0 IRS EIN walkthrough, LLC formation, PRO signup |
| [`career-strategist.md`](file:///Users/patmini/artispreneur.com/agents/instructions/career-strategist.md) | `career-strategist` | Career coach: 30/60/90 plans, weekly wins, bottleneck triage |
