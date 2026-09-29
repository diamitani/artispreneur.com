# Tool Specification: `catalog_lookup`

**Identifier:** `catalog_lookup`  
**Runtime:** LangChain (`@langchain/core/tools`)  
**Source Code:** [`agents/langchain/tools.ts:catalogLookupTool`](file:///Users/patmini/artispreneur.com/agents/langchain/tools.ts#L129)  
**Authorized Consumers:** `distribution-manager`, `epk-builder`, `finance-manager`, `master-music-catalogue`

---

## 1. Description
Queries the artist's Catana music catalogue to retrieve verified track metadata, ISRC codes, DDEX compliance status, tempo (BPM), musical key, audio file links, and sync-readiness completeness ratings.

## 2. Input Schema (Zod)
```typescript
z.object({
  artistId: z.string().optional().describe("Unique artist ID in Supabase"),
  isrc: z.string().optional().describe("12-character International Standard Recording Code"),
  title: z.string().optional().describe("Track title keyword search"),
})
```

## 3. Return Payload Example
```json
{
  "status": "found",
  "track": {
    "title": "Late Nights",
    "artist": "Jay Rivers",
    "isrc": "US-AP1-26-00104",
    "status": "released",
    "completenessRating": 4,
    "completenessTier": "Sync-Ready",
    "bpm": 96,
    "key": "E minor",
    "splitsDefined": true
  },
  "guidance": "Use verified track metadata when drafting EPKs and pitch emails."
}
```

## 4. Operational Guardrails
- **Sync Completeness:** Never declare a track "Sync-Ready" or "Distribution-Ready" if splits, instrumental master, or ISRC are missing.
- **Data Integrity:** When pulling metadata into an EPK or rollout plan, use the exact spelling, ISRC, and key returned by the catalogue.
