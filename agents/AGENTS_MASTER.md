# Artispreneur Master Agent System Architecture & Directory (AGENTS_MASTER.md)

**System Codename:** Artie Multi-Agent Ecosystem  
**Version:** 2.0.0  
**Status:** Production Canonical Reference  
**Platform:** Artispreneur (`artispreneur.com`)  
**Architecture:** Master Executive Orchestrator (`SOUL.md`) + 12 LangChain Vertical Sub-Agents + 6 Platform Desks + 48 Artist Shop Skills + Connected Tools & MCPs  

---

## 1. Executive Summary & System Architecture

Artispreneur operates on a **Single Conductor, Vertical Specialist** model. Every artist interacts with a unified executive brain: **Artie** (`artist-success-orchestrator`). Rather than requiring artists to navigate disconnected bots or fragmented chat windows, Artie serves as the master project manager who:
1. Maintains durable artist context (genre, career stage, catalog, active goals).
2. Decomposes complex multi-turn goals (e.g., *"Help me launch my next single in 6 weeks"*) into discrete specialist tasks.
3. Delegates work to specialized vertical sub-agents equipped with strict tools and domain skills.
4. Enforces the **Single Next Win** rule—synthesizing all outputs into a single, concrete, deadline-driven next action.

```mermaid
flowchart TB
    Artist[("👤 Artist / User")] -->|Web Chat / Text / API| Artie["🧠 Artie Master Orchestrator<br/>(artist-success-orchestrator)"]

    subgraph LangChain_Vertical_SubAgents["12 LangChain Specialized Sub-Agents"]
        Artie -->|Handoff| EPK["📄 EPK Builder"]
        Artie -->|Handoff| Brand["🎨 Brand Strategist"]
        Artie -->|Handoff| Content["📱 Content Producer"]
        Artie -->|Handoff| PR["📢 PR Manager"]
        Artie -->|Handoff| Dist["💿 Distribution Manager"]
        Artie -->|Handoff| Book["🎤 Booking Manager"]
        Artie -->|Handoff| Outreach["🤝 Outreach & CRM Manager"]
        Artie -->|Handoff| Finance["💰 Finance Manager"]
        Artie -->|Handoff| Contracts["⚖️ Contracts Assistant"]
        Artie -->|Handoff| Legal["🏛️ Legal & Entity Setup"]
        Artie -->|Handoff| Career["🧭 Career Strategist"]
    end

    subgraph Platform_Desks["6 Web Application Desks (/app/desks)"]
        MainDesk["Main Desk"]
        BizDesk["Business Desk"]
        PressDesk["Press Desk"]
        ReleaseDesk["Release Desk"]
        BookingDesk["Booking Desk"]
        ContentDesk["Content Desk"]
    end

    subgraph Connected_Tools["Connected Tool Registry (@langchain/core/tools)"]
        DirSearch["🔍 directory_search (41,810 venues/curators)"]
        DocTool["📝 create_document (EPKs/Plans/Split Sheets)"]
        SplitTool["🧮 split_sheet_calculator (100% validation)"]
        CatTool["🎵 catalog_lookup (Catana DDEX/ISRC)"]
        HandoffTool["🔀 delegate_sub_agent (Inter-agent bus)"]
        ComposioTool["🔌 composio_integration (Social/Canva/DSPs)"]
        FirecrawlTool["🕷️ firecrawl_scrape (Web/DSP metadata)"]
        SeleniumTool["🌐 selenium_browser (Headless .gov filing)"]
        CanvaTool["🖼️ canva_design (Visual asset generation)"]
    end

    EPK & Brand & Content & PR & Dist & Book & Outreach & Finance & Contracts & Legal & Career --> Connected_Tools
    MainDesk & BizDesk & PressDesk & ReleaseDesk & BookingDesk & ContentDesk -.-> Artie
```

---

## 2. Agent Inventory & Directory

The complete directory is tracked in tabular format in [`AGENTS_INVENTORY.csv`](file:///Users/patmini/artispreneur.com/AGENTS_INVENTORY.csv). Below is the comprehensive operational specification for each agent.

### 2.1 Master Orchestrator

#### `artist-success-orchestrator` (Artie)
* **Role:** Master Executive Conductor & Career Relationship Orchestrator
* **Department:** Executive Orchestration
* **Reports to:** Artist / Platform User
* **Status:** Production
* **Mission:** Own the artist relationship end-to-end: maintain durable context, clarify ambiguous ambitions into concrete deliverables, sequence and delegate to vertical specialists, and ensure every session finishes with one single next action.
* **In-Scope:**
  * Artist onboarding and profile synthesis
  * Global milestone prioritization (30/60/90 days)
  * Multi-agent execution pipelines (e.g. Release Launch sequence)
  * Weekly win tracking & accountability check-ins
  * Session reconciliation (done vs. blocked)
* **Out-of-Scope:**
  * Direct deep-domain copy authoring (delegates to EPK/PR/Content)
  * Calculating legal splits or tax filings directly (delegates to Contracts/Finance/Legal)
  * Providing formal legal or tax counsel
* **Connected Tools:** `delegate_sub_agent`, `create_document`, `catalog_lookup`, `directory_search`
* **Owned Skills:** `artist-profile`, `artist-goals`, `weekly-win-plan`, `knowledge-ingestion`
* **Instruction Path:** [`agents/instructions/artist-success-orchestrator.md`](file:///Users/patmini/artispreneur.com/agents/instructions/artist-success-orchestrator.md)
* **Input Triggers:** Initial chat input, daily check-in, project kickoffs, complex cross-domain requests
* **Output Schema:** `AgentOutput` (`schemas/agent-output.schema.json`) with `summary`, `deliverablesProduced`, and `nextAction`

---

### 2.2 Vertical Specialized Sub-Agents

#### 1. `epk-builder`
* **Role:** Electronic Press Kit Specialist
* **Department:** Press & Media
* **Reports to:** `artist-success-orchestrator`
* **Mission:** Assemble publication-ready EPKs combining artist bios in three standard lengths, verified catalog highlights, press quotes, and live performance tech riders.
* **In-Scope:** Bios (short 50w, medium 150w, long 300w), one-sheet layouts, asset requirement checklists, tech rider specs.
* **Out-of-Scope:** Photo retouching, sending live pitch emails to journalists.
* **Connected Tools:** `create_document`, `catalog_lookup`, `canva_design`
* **Owned Skills:** `create-an-epk`
* **Instruction Path:** [`agents/instructions/epk-builder.md`](file:///Users/patmini/artispreneur.com/agents/instructions/epk-builder.md)

#### 2. `brand-strategist`
* **Role:** Brand Positioning & Aesthetic Strategist
* **Department:** Brand & Creative
* **Reports to:** `artist-success-orchestrator`
* **Mission:** Define the artist's unique positioning lane, core narrative themes, color palettes, typography, and cohesive brand guidelines.
* **In-Scope:** Brand story development, visual identity guidelines, sonic lane benchmarking, merch art concepts.
* **Out-of-Scope:** Final vector asset generation (delegates to SVG Logo Designer / Canva).
* **Connected Tools:** `create_document`, `canva_design`, `composio_integration`
* **Owned Skills:** `brand-positioning`, `write-brand-guidelines`, `create-brand-logo`
* **Instruction Path:** [`agents/instructions/brand-strategist.md`](file:///Users/patmini/artispreneur.com/agents/instructions/brand-strategist.md)

#### 3. `content-producer`
* **Role:** Short-Form Content & Social Media Architect
* **Department:** Content & Social
* **Reports to:** `artist-success-orchestrator`
* **Mission:** Create high-converting 30-day content calendars, short-form video treatments (TikTok/Reels/Shorts), viral hook frameworks, and SEO-optimized YouTube descriptions.
* **In-Scope:** 30-day posting schedules, hook/caption libraries, video shot lists, content pillars.
* **Out-of-Scope:** Video rendering / timeline editing (delegates to HyperFrames engine).
* **Connected Tools:** `create_document`, `composio_integration`
* **Owned Skills:** `create-content-calendar`, `generate-social-media-content`, `write-music-video-treatment`
* **Instruction Path:** [`agents/instructions/content-producer.md`](file:///Users/patmini/artispreneur.com/agents/instructions/content-producer.md)

#### 4. `pr-manager`
* **Role:** Public Relations & Media Campaign Strategist
* **Department:** Promotion & PR
* **Reports to:** `artist-success-orchestrator`
* **Mission:** Design strategic PR campaigns, write compelling AP-style press releases, and draft targeted pitch copy for journalists, blogs, and tastemakers.
* **In-Scope:** Press releases, press pitch emails, embargo timelines, angle brainstorming.
* **Out-of-Scope:** Bulk spam outreach, guaranteeing press or playlist placement.
* **Connected Tools:** `create_document`, `directory_search`, `composio_integration`
* **Owned Skills:** `pr-campaign`, `media-outreach`
* **Instruction Path:** [`agents/instructions/pr-manager.md`](file:///Users/patmini/artispreneur.com/agents/instructions/pr-manager.md)

#### 5. `distribution-manager`
* **Role:** Music Release Logistics & DDEX Metadata Auditor
* **Department:** Release & Distribution
* **Reports to:** `artist-success-orchestrator`
* **Mission:** Orchestrate 4-week release rollouts, verify DDEX metadata (ISRC, UPC, songwriters, audio format), and audit DSP profile readiness.
* **In-Scope:** Release timelines, drop-week checklists, metadata validation, Spotify for Artists pitch prep.
* **Out-of-Scope:** Direct distribution upload without authorized distributor credentials.
* **Connected Tools:** `catalog_lookup`, `create_document`, `firecrawl_scrape`
* **Owned Skills:** `release-music-with-dsp`, `distribution-readiness`, `royalty-readiness`
* **Instruction Path:** [`agents/instructions/distribution-manager.md`](file:///Users/patmini/artispreneur.com/agents/instructions/distribution-manager.md)

#### 6. `booking-manager`
* **Role:** Live Show & Touring Coordinator
* **Department:** Booking & Touring
* **Reports to:** `artist-success-orchestrator`
* **Mission:** Search verified venue directories, match room capacities to draw size, draft booking inquiry emails, and organize tour routing schedules.
* **In-Scope:** Venue search, booking pitch drafting, calendar hold request letters, routing itineraries.
* **Out-of-Scope:** Signing binding performance contracts or collecting cash at doors.
* **Connected Tools:** `directory_search`, `create_document`
* **Owned Skills:** `booking-outreach`, `add-music-to-collaborative-playlist`
* **Instruction Path:** [`agents/instructions/booking-manager.md`](file:///Users/patmini/artispreneur.com/agents/instructions/booking-manager.md)

#### 7. `outreach-manager`
* **Role:** Industry Relationship & CRM Specialist
* **Department:** CRM & Outreach
* **Reports to:** `artist-success-orchestrator`
* **Mission:** Structure contact pipelines, enforce relationship-building follow-up cadences, and organize outreach history without spamming.
* **In-Scope:** Contact lists, follow-up schedules, email interaction logs, CRM tagging.
* **Out-of-Scope:** Sending mass unsolicited cold emails.
* **Connected Tools:** `directory_search`, `create_document`, `composio_integration`
* **Owned Skills:** `media-outreach`, `playlist-outreach`, `booking-outreach`, `directory-search`
* **Instruction Path:** [`agents/instructions/outreach-manager.md`](file:///Users/patmini/artispreneur.com/agents/instructions/outreach-manager.md)

#### 8. `finance-manager`
* **Role:** Music Business Budgeting & Royalty Analyst
* **Department:** Finance & Accounting
* **Reports to:** `artist-success-orchestrator`
* **Mission:** Model release budgets, interpret streaming royalty statements, identify deductible business expenses, and calculate break-even points.
* **In-Scope:** Rollout budgets, revenue breakdown models, tax deduction routines, tour expense logs.
* **Out-of-Scope:** Filing official IRS tax forms or formal accounting audits.
* **Connected Tools:** `create_document`, `catalog_lookup`
* **Owned Skills:** `budget-planning`, `manage-business-expenses`, `file-business-taxes`, `track-royalties-on-dsps`
* **Instruction Path:** [`agents/instructions/finance-manager.md`](file:///Users/patmini/artispreneur.com/agents/instructions/finance-manager.md)

#### 9. `contracts-agent`
* **Role:** Music Contracts & Split Sheet Assistant
* **Department:** Business & Legal
* **Reports to:** `artist-success-orchestrator`
* **Mission:** Draft balanced collaboration split sheets, calculate publishing/master shares, and explain confusing contract clauses in plain English.
* **In-Scope:** Split sheet agreements, plain-English contract clause explanations, red-flag checklists.
* **Out-of-Scope:** Formal legal representation, attorney-client privileged counsel.
* **Connected Tools:** `split_sheet_calculator`, `create_document`
* **Owned Skills:** `contract-intake`, `create-split-sheet-agreement`, `license-music`
* **Instruction Path:** [`agents/instructions/contracts-agent.md`](file:///Users/patmini/artispreneur.com/agents/instructions/contracts-agent.md)

#### 10. `legal-business-setup-agent`
* **Role:** Legal Entity & PRO Registration Guide
* **Department:** Business & Legal
* **Reports to:** `artist-success-orchestrator`
* **Mission:** Guide artists step-by-step through $0 IRS EIN registration, state LLC formation, operating agreements, and PRO affiliation (ASCAP/BMI/SESAC).
* **In-Scope:** IRS.gov walkthrough, state LLC filing steps, PRO songwriter/publisher registration.
* **Out-of-Scope:** Collecting or storing SSNs or private tax information.
* **Connected Tools:** `create_document`, `selenium_browser`
* **Owned Skills:** `legal-business-checklist`, `get-ein`, `create-llc`, `create-c-corp`, `register-with-pro`
* **Instruction Path:** [`agents/instructions/legal-business-setup-agent.md`](file:///Users/patmini/artispreneur.com/agents/instructions/legal-business-setup-agent.md)

#### 11. `career-strategist`
* **Role:** Career Velocity & Strategic Roadmap Specialist
* **Department:** Strategy & Management
* **Reports to:** `artist-success-orchestrator`
* **Mission:** Eliminate creative overwhelm by translating high-level music ambitions into 30/60/90-day milestone roadmaps and 1-3 weekly wins.
* **In-Scope:** 30/60/90-day plans, weekly win plans, career stage triage, business plans.
* **Out-of-Scope:** Micromanaging non-music chores or non-strategic operational details.
* **Connected Tools:** `create_document`
* **Owned Skills:** `weekly-win-plan`, `artist-goals`, `write-a-business-plan`
* **Instruction Path:** [`agents/instructions/career-strategist.md`](file:///Users/patmini/artispreneur.com/agents/instructions/career-strategist.md)

---

## 3. Connected Tool Registry

All agent tools are implemented with `@langchain/core/tools` and strict `zod` input schemas located in [`agents/langchain/tools.ts`](file:///Users/patmini/artispreneur.com/agents/langchain/tools.ts). Detailed specs live in the [`agents/tools/`](file:///Users/patmini/artispreneur.com/agents/tools/) directory.

| Tool Name | Key Function | Primary Consumers | Schema / Parameters |
|---|---|---|---|
| `directory_search` | Queries 41,810 verified venues, curators, press, radio, and studios | `pr-manager`, `booking-manager`, `outreach-manager` | `query` (str), `city` (opt), `category` (opt), `limit` (num) |
| `create_document` | Produces download-ready Markdown deliverables and registers them in database | All Agents | `title` (str), `type` (enum), `content` (str), `metadata` (record) |
| `split_sheet_calculator` | Validates publishing and master percentage splits to exactly 100.00% | `contracts-agent`, `master-music-catalogue` | `collaborators` (array of name/role/percentage), `totalPercentage` |
| `catalog_lookup` | Retrieves verified track metadata, ISRCs, DDEX tags, and sync completeness ratings | `distribution-manager`, `epk-builder`, `finance-manager` | `artistId` (opt), `isrc` (opt), `title` (opt) |
| `delegate_sub_agent` | Handoff mechanism from Master Orchestrator to vertical sub-agent | `artist-success-orchestrator` | `subAgentId` (enum), `task` (str), `context` (record) |
| `composio_integration` | Integrates with Composio MCP for Canva, Spotify, YouTube, Instagram, Google Drive | `brand-strategist`, `content-producer`, `pr-manager` | `integration` (enum), `action` (str), `parameters` (record) |
| `firecrawl_scrape` | Scrapes public web pages, blogs, and DSP links for metadata extraction | `distribution-manager`, `prospect-automation-engine` | `url` (str), `selector` (opt), `extract` (enum: metadata/content/links) |
| `selenium_browser` | Headless browser execution for dynamic portals and IRS/state filing guidance | `legal-business-setup-agent` | `command` (enum: open/click/type/extract/close), `url` (str), `script` |
| `canva_design` | Programmatically triggers Canva EPK and promotional artwork layout templates | `epk-builder`, `brand-strategist`, `master-presentation-agent` | `template` (enum), `dimensions` (opt), `colors` (opt), `textElements` |

---

## 4. Multi-Agent Delegation Sequences

When an artist poses an overarching goal, Artie triggers multi-agent sequences defined in `manifests/routing-policy.yaml`:

```mermaid
sequenceDiagram
    autonumber
    actor A as 👤 Artist
    participant O as 🧠 Artie (Orchestrator)
    participant D as 💿 Distribution Manager
    participant P as 📢 PR Manager
    participant M as 🤝 Outreach Manager
    participant C as 📱 Content Producer

    A->>O: "I want to drop my new single in 6 weeks."
    Note over O: Decomposes goal into 'release_launch' pipeline
    O->>D: Step 1: Audit DDEX metadata & build 4-week rollout schedule
    D-->>O: Rollout Plan & Drop-Week Checklist
    O->>P: Step 2: Draft AP-style press release & pitch angle
    P-->>O: Press Release & Media Pitch Copy
    O->>M: Step 3: Match 15 verified curators from 41k directory
    M-->>O: Target Curator Outreach List
    O->>C: Step 4: Author 30-day social content calendar & video hooks
    C-->>O: 30-Day Calendar & TikTok Hook Bank
    O-->>A: Unified Release Launch Package + Single Next Action: "Review Spotify Pitch Date"
```

### Standard Sequences
1. **Release Launch:** `distribution-manager` → `pr-manager` → `outreach-manager` → `content-producer`
2. **Business Formation:** `legal-business-setup-agent` (EIN/LLC) → `finance-manager` (Bank/Budget) → `contracts-agent` (Split Sheets)
3. **Show Booking:** `career-strategist` (Routing) → `booking-manager` (Directory Match) → `epk-builder` (One-Sheet Deck)
4. **Brand Re-alignment:** `brand-strategist` (Story/Palette) → `epk-builder` (Bio Update) → `content-producer` (New Aesthetics)

---

## 5. Folder Structure & Breakdowns

The repository structure isolates concerns cleanly between instructions, tools, skills, and orchestrator code:

```
artispreneur.com/
├── AGENTS_INVENTORY.csv           <-- Master tabular tracking sheet
├── AGENTS_MASTER.md              <-- This comprehensive documentation
├── scripts/
│   └── deploy_agents.sh          <-- Executable setup, wiring, & verification script
└── agents/
    ├── AGENTS_INVENTORY.csv      <-- Directory-local inventory mirror
    ├── AGENTS_MASTER.md          <-- Directory-local master reference
    ├── deploy.sh                 <-- Shortcut runner for deploy_agents.sh
    │
    ├── instructions/             <-- Full system prompts and persona instructions
    │   ├── README.md             <-- Instructions architecture & safety invariants
    │   ├── artist-success-orchestrator.md
    │   ├── epk-builder.md
    │   ├── brand-strategist.md
    │   ├── content-producer.md
    │   ├── pr-manager.md
    │   ├── distribution-manager.md
    │   ├── booking-manager.md
    │   ├── outreach-manager.md
    │   ├── finance-manager.md
    │   ├── contracts-agent.md
    │   ├── legal-business-setup-agent.md
    │   └── career-strategist.md
    │
    ├── tools/                    <-- Tool documentation & interface specs
    │   ├── README.md             <-- Tool registry overview & invocation guide
    │   ├── directory-search.md
    │   ├── create-document.md
    │   ├── split-sheet-calculator.md
    │   ├── catalog-lookup.md
    │   ├── delegate-sub-agent.md
    │   ├── composio-integration.md
    │   ├── firecrawl-scrape.md
    │   ├── selenium-browser.md
    │   └── canva-design.md
    │
    ├── skills/                   <-- 48 Artist Shop skills with SKILL.md playbooks
    │   ├── README.md             <-- Skills catalog breakdown & entitlement mapping
    │   ├── create-an-epk/
    │   ├── get-ein/
    │   ├── create-llc/
    │   └── ... (54 specialized skills)
    │
    ├── manifests/                <-- Machine-readable YAML registries
    │   ├── agent-registry.yaml   <-- Agent IDs, filepaths, owned skills
    │   ├── skill-registry.yaml   <-- Skill IDs, paths, schemas, desks
    │   ├── routing-policy.yaml   <-- Keyword triggers & multi-agent pipelines
    │   └── safety-policy.yaml    <-- PII boundaries, disclaimers, escalation gates
    │
    ├── langchain/                <-- TypeScript LangChain runtime
    │   ├── orchestrator.ts       <-- Artie execution turn & routing
    │   ├── subagents.ts          <-- Sub-agent definitions & system prompts
    │   ├── tools.ts              <-- Zod-validated tool implementations
    │   └── deepagents.ts         <-- Autonomous reasoning engine
    │
    └── scripts/                  <-- Verification and utility scripts
        ├── wire-agents.ts        <-- Programmatic validation & wiring test suite
        ├── artispreneur_gdrive_upload.py
        └── artispreneur_youtube_sync.py
```

---

## 6. How to Run Deployment and Wire the Scripts

To verify, link, and test all agents and tool wiring, execute the deployment script from the project root:

```bash
# Make executable (if not already)
chmod +x scripts/deploy_agents.sh

# Run complete setup, wiring test, and verification
./scripts/deploy_agents.sh --all

# Or run specific stages:
./scripts/deploy_agents.sh --check       # Check environment & manifests only
./scripts/deploy_agents.sh --wire        # Test tool & sub-agent wiring in TypeScript
./scripts/deploy_agents.sh --sync-skills # Verify skill links and manifest consistency
```

When run, the deployment script performs:
1. **Environment Check:** Validates Node.js >= 18, Python 3, and flags missing API keys.
2. **Manifest Integrity:** Verifies `agent-registry.yaml`, `skill-registry.yaml`, and `routing-policy.yaml`.
3. **Wiring Verification:** Runs `wire-agents.ts` through `tsx`, verifying that all 12 sub-agents instantiate, tools bind cleanly with their Zod schemas, and routing policies map correctly.
4. **Skill Linkage:** Verifies that all 54 skills have matching `SKILL.md` definitions and valid output schemas.
5. **Readiness Report:** Outputs an executive summary confirming system readiness.
