# Tool Specification: `selenium_browser`

**Identifier:** `selenium_browser`  
**Runtime:** LangChain (`@langchain/core/tools`) / Selenium WebDriver  
**Source Code:** [`agents/langchain/tools.ts:seleniumBrowserTool`](file:///Users/patmini/artispreneur.com/agents/langchain/tools.ts#L249)  
**Authorized Consumers:** `legal-business-setup-agent`

---

## 1. Description
Controls a headless browser for assisting artists through multi-step government and organization registration flows (such as IRS.gov EIN registration or state Secretary of State entity filings) where complex JavaScript form progression is required.

## 2. Input Schema (Zod)
```typescript
z.object({
  command: z.enum(["open", "click", "type", "extract", "close"]),
  url: z.string().optional().describe("URL to navigate to"),
  script: z.string().optional().describe("JavaScript script to execute in browser"),
  waitFor: z.string().optional().describe("Selector or timeout to wait for"),
})
```

## 3. Operational Guardrails
- **No SSN / Sensitive PII Input:** The agent is strictly barred from passing Social Security Numbers, individual Taxpayer Identification Numbers, or credit card secrets through the browser tool.
- **Guidance & Pre-fill Only:** For final submissions, the agent prepares the session and prompts the human artist to review and submit.
