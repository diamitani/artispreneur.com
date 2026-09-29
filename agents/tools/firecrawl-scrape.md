# Tool Specification: `firecrawl_scrape`

**Identifier:** `firecrawl_scrape`  
**Runtime:** LangChain (`@langchain/core/tools`) / Firecrawl API  
**Source Code:** [`agents/langchain/tools.ts:firecrawlScrapeTool`](file:///Users/patmini/artispreneur.com/agents/langchain/tools.ts#L225)  
**Authorized Consumers:** `distribution-manager`, `outreach-manager`, `prospect-automation-engine`

---

## 1. Description
Scrapes and parses web pages into clean LLM-ready markdown or structured JSON. Used for extracting track metadata from Spotify/Apple Music share links, reading music blog submission guidelines, and gathering press mentions.

## 2. Input Schema (Zod)
```typescript
z.object({
  url: z.string().describe("Target URL to scrape"),
  selector: z.string().optional().describe("Optional CSS selector to isolate specific elements"),
  extract: z.enum(["metadata", "content", "links"]).optional().describe("Extraction focus mode"),
})
```

## 3. Operational Guardrails
- **Robots.txt & Rate Limiting:** Enforces polite scraping cadences with backoff.
- **Data Truncation:** Scraped text content is automatically capped to 50KB to preserve model token context.
