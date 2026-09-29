# Tool Specification: `create_document`

**Identifier:** `create_document`  
**Runtime:** LangChain (`@langchain/core/tools`)  
**Source Code:** [`agents/langchain/tools.ts:createDocumentTool`](file:///Users/patmini/artispreneur.com/agents/langchain/tools.ts#L66)  
**Authorized Consumers:** All Agents (`epk-builder`, `contracts-agent`, `pr-manager`, `distribution-manager`, `finance-manager`, `legal-business-setup-agent`, `career-strategist`, `content-producer`, etc.)

---

## 1. Description
Generates an official, download-ready Markdown deliverable (e.g., EPK One-Sheet, Bio Pack, Rollout Plan, Split Sheet Agreement, Press Release) and registers it in the artist's library.

## 2. Input Schema (Zod)
```typescript
z.object({
  title: z.string().describe("Document title, e.g. 'Jay Rivers — 2026 EPK One-Sheet'"),
  type: z.enum(["epk", "bio", "rollout_plan", "split_sheet", "contract", "press_release", "checklist"]),
  content: z.string().describe("Complete formatted Markdown content of the deliverable."),
  metadata: z.record(z.string(), z.any()).optional().describe("Associated metadata (artist name, genre, version)."),
})
```

## 3. Return Payload Example
```json
{
  "status": "produced",
  "documentId": "doc_1727482800000",
  "title": "Jay Rivers — 2026 EPK One-Sheet",
  "type": "epk",
  "lengthCharacters": 2840,
  "downloadUrl": "/api/documents/download?id=doc_1727482800000",
  "metadata": { "artistName": "Jay Rivers", "version": "1.0" },
  "nextAction": "Render deliverable card in chat and summarize usage in 1-2 sentences."
}
```

## 4. Operational Guardrails
- **Full Deliverable Output:** Must contain the complete, production-ready document body (no placeholders or truncated bullet points).
- **Entitlement Verification:** Before calling `create_document`, the agent must ensure the user has unlocked the associated skill or has an active preview grant.
