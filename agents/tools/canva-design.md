# Tool Specification: `canva_design`

**Identifier:** `canva_design`  
**Runtime:** LangChain (`@langchain/core/tools`) / Canva Connect API  
**Source Code:** [`agents/langchain/tools.ts:canvaDesignTool`](file:///Users/patmini/artispreneur.com/agents/langchain/tools.ts#L275)  
**Authorized Consumers:** `epk-builder`, `brand-strategist`, `master-presentation-agent`

---

## 1. Description
Triggers automated design layout generation for EPK one-sheets, booking overview decks, press kit graphic headers, and social promo assets using pre-formatted brand templates.

## 2. Input Schema (Zod)
```typescript
z.object({
  template: z.enum(["epk_one_sheet", "epk_booking", "epk_media", "epk_brand", "general_epk"]),
  dimensions: z.object({ width: z.number(), height: z.number() }).optional(),
  colors: z.record(z.string(), z.string()).optional(),
  textElements: z.array(z.object({
    text: z.string(),
    position: z.string(),
    style: z.string()
  })).optional(),
})
```

## 3. Operational Guardrails
- **Brand Consistency:** Always inject the artist's verified primary and secondary hex palette codes into the `colors` parameter.
- **Export Formats:** Generates preview links and direct PNG/PDF export paths for integration with the artist's canvas.
