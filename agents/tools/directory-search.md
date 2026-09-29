# Tool Specification: `directory_search`

**Identifier:** `directory_search`  
**Runtime:** LangChain (`@langchain/core/tools`)  
**Source Code:** [`agents/langchain/tools.ts:directorySearchTool`](file:///Users/patmini/artispreneur.com/agents/langchain/tools.ts#L12)  
**Authorized Consumers:** `pr-manager`, `booking-manager`, `outreach-manager`, `artist-success-orchestrator`

---

## 1. Description
Queries the curated database of **41,810 verified music industry listings** across venues, playlist curators, music press/blogs, radio stations, and recording studios.

## 2. Input Schema (Zod)
```typescript
z.object({
  query: z.string().describe("Search keywords, e.g. 'R&B venues', 'indie playlist curators'"),
  city: z.string().optional().describe("City filter, e.g. 'Chicago', 'Atlanta', 'Los Angeles'"),
  category: z.enum(["venue", "curator", "press", "radio", "studio", "all"]).optional(),
  limit: z.number().optional().default(5),
})
```

## 3. Return Payload Example
```json
{
  "status": "success",
  "query": "indie playlist curators",
  "filter": { "city": "Global", "category": "curator" },
  "totalMatches": 41810,
  "results": [
    {
      "name": "Fresh Finds R&B Editorial Hub",
      "category": "curator",
      "city": "Global",
      "description": "Curated DSP playlist hub spotlighting emerging independent R&B and neo-soul artists.",
      "contactStatus": "verified"
    }
  ],
  "guidance": "Present results as a short scannable list. Never fabricate contact info or names."
}
```

## 4. Operational Guardrails
- **Zero Fabrication:** Agents must never invent email addresses, phone numbers, or contact names not present in the verified result.
- **Quota & Formatting:** Always limit results to between 3 and 10 entries per turn to avoid message bloating.
