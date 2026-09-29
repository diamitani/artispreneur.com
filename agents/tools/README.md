# Connected Tools Registry (`agents/tools/`)

All agents in the Artispreneur ecosystem interact with the physical and digital world through strongly-typed, schema-validated tools built with `@langchain/core/tools` and `zod`.

Source implementation: [`agents/langchain/tools.ts`](file:///Users/patmini/artispreneur.com/agents/langchain/tools.ts)

---

## 1. Tool Architectural Principles

1. **Strict Zod Schemas:** Every tool parameter is validated at invocation time. Invalid types immediately throw readable errors rather than poisoning agent context.
2. **Deterministic Output Contracts:** Every tool returns structured JSON with an explicit status flag (`success`, `found`, `produced`, `error`), payload data, and plain-language guidance for how the calling agent should present results to the artist.
3. **No Hallucinated Contacts or PII:** Tools connecting to directories (`directory_search`) or filing portals (`selenium_browser`) strictly refuse to fabricate information or solicit sensitive credentials (SSNs, banking passwords).
4. **Auditability & Idempotency:** Financial and legal tools (`split_sheet_calculator`, `create_document`) generate verifiable checksums and reproducible artifacts.

---

## 2. Tool Directory & Specifications

| Spec File | Tool ID | Primary Purpose | Authorized Sub-Agents |
|---|---|---|---|
| [`directory-search.md`](file:///Users/patmini/artispreneur.com/agents/tools/directory-search.md) | `directory_search` | Query 41,810 verified venues, curators, press, radio, studios | `pr-manager`, `booking-manager`, `outreach-manager` |
| [`create-document.md`](file:///Users/patmini/artispreneur.com/agents/tools/create-document.md) | `create_document` | Generate downloadable Markdown deliverables (EPKs, bios, rollout plans) | All Agents |
| [`split-sheet-calculator.md`](file:///Users/patmini/artispreneur.com/agents/tools/split-sheet-calculator.md) | `split_sheet_calculator` | Validate 100.00% split percentages for master & publishing | `contracts-agent`, `finance-manager` |
| [`catalog-lookup.md`](file:///Users/patmini/artispreneur.com/agents/tools/catalog-lookup.md) | `catalog_lookup` | Query Catana catalog for ISRCs, BPM, key, and sync readiness | `distribution-manager`, `epk-builder`, `finance-manager` |
| [`delegate-sub-agent.md`](file:///Users/patmini/artispreneur.com/agents/tools/delegate-sub-agent.md) | `delegate_sub_agent` | Execute handoff from Master Orchestrator to specialist sub-agent | `artist-success-orchestrator` |
| [`composio-integration.md`](file:///Users/patmini/artispreneur.com/agents/tools/composio-integration.md) | `composio_integration` | Connect to Composio MCP for Canva, Spotify, YouTube, Socials, GDrive | `brand-strategist`, `content-producer`, `pr-manager` |
| [`firecrawl-scrape.md`](file:///Users/patmini/artispreneur.com/agents/tools/firecrawl-scrape.md) | `firecrawl_scrape` | Extract web metadata and article content from blogs and DSPs | `distribution-manager`, `prospect-automation-engine` |
| [`selenium-browser.md`](file:///Users/patmini/artispreneur.com/agents/tools/selenium-browser.md) | `selenium_browser` | Automate headless browser interaction for official government portals | `legal-business-setup-agent` |
| [`canva-design.md`](file:///Users/patmini/artispreneur.com/agents/tools/canva-design.md) | `canva_design` | Programmatically generate visual EPK cards and cover templates | `epk-builder`, `brand-strategist` |
| [`supabase-storage.md`](file:///Users/patmini/artispreneur.com/agents/tools/supabase-storage.md) | `supabase_storage` | Persist agent artifacts, runs, and audio files to secure RLS storage | All Agents |

---

## 3. How to Wire a New Tool

1. **Define the Schema & Tool:** In [`agents/langchain/tools.ts`](file:///Users/patmini/artispreneur.com/agents/langchain/tools.ts), define the tool using `tool(async (args) => { ... }, { name, description, schema })`.
2. **Add to `ALL_LANGCHAIN_TOOLS`:** Export the new tool in the global array.
3. **Register in Sub-Agents:** In [`agents/langchain/subagents.ts`](file:///Users/patmini/artispreneur.com/agents/langchain/subagents.ts), add the tool to the `tools` array of authorized sub-agents.
4. **Document Spec:** Create `<tool-name>.md` in `agents/tools/` outlining parameters, returns, and safety constraints.
5. **Run Verification:** Execute `./scripts/deploy_agents.sh --wire` to validate compilation and schema binding.
