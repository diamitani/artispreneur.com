# Tool Specification: `split_sheet_calculator`

**Identifier:** `split_sheet_calculator`  
**Runtime:** LangChain (`@langchain/core/tools`)  
**Source Code:** [`agents/langchain/tools.ts:splitSheetCalculatorTool`](file:///Users/patmini/artispreneur.com/agents/langchain/tools.ts#L95)  
**Authorized Consumers:** `contracts-agent`, `finance-manager`, `master-music-catalogue`

---

## 1. Description
Calculates and verifies publishing (composition) and master (sound recording) ownership percentages across songwriters, producers, and featured artists. Strictly enforces the **100.00% invariant**.

## 2. Input Schema (Zod)
```typescript
z.object({
  collaborators: z.array(
    z.object({
      name: z.string(),
      role: z.string(),
      percentage: z.number(),
      proAffiliation: z.string().optional(),
    })
  ),
  totalPercentage: z.number().optional().default(100),
})
```

## 3. Return Payload Example
```json
{
  "status": "valid",
  "sumPercentage": 100,
  "collaborators": [
    { "name": "Jay Rivers", "role": "Songwriter/Topline", "percentage": 50, "proAffiliation": "BMI" },
    { "name": "Marcus Vance", "role": "Producer/Composer", "percentage": 50, "proAffiliation": "ASCAP" }
  ],
  "error": null,
  "disclaimer": "General educational information only, not formal legal advice. Review with a music attorney."
}
```

## 4. Operational Guardrails
- **100% Invariant:** If `sumPercentage != 100`, the tool returns `"status": "unbalanced"` and an explicit error instructing the agent to prompt the artist for percentage adjustments.
- **Mandatory Legal Disclaimer:** The agent must always include the educational disclaimer stating that split sheets provide preparation and agreement clarity, not formal legal counsel.
