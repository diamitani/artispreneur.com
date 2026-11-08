# Tool Specification: `directory_search`

**Identifier:** `directory_search`  
**Runtime:** LangChain (`@langchain/core/tools`)  
**Source Code:** [`agents/langchain/tools.ts:directorySearchTool`](file:///Users/patmini/artispreneur.com/agents/langchain/tools.ts)  
**Authorized Consumers:** `pr-manager`, `booking-manager`, `outreach-manager`, `artist-success-orchestrator`

---

## 1. Description
Runs a live query against the Artispreneur industry directory (Supabase view
`directory_listings_public`, via `searchDirectory` in `lib/directory.ts`):
venues, playlist curators, press outlets, radio stations, and studios.

This tool has no signed-in user, so it always uses the **public tier**:
contact email and phone are never returned (entitlements fail closed). The
chat route's `search_directory` tool in `app/api/chat/tools.ts` serves the
contacts tier with real auth.

## 2. Input Schema (Zod)
```typescript
z.object({
  query: z.string().min(1).max(120),
  state: z.string().optional(),            // two-letter US state code, e.g. "IL"
  category: z.enum(["venue", "curator", "press", "radio", "studio", "all"]).optional(),
  limit: z.number().int().min(1).max(10).optional().default(5),
})
```
Category mapping: `venue` → Venues, `curator` → Playlists, `radio` → Radio,
`studio` → Studios; `press` and `all` search every category.

## 3. Return Payload
Results are whatever the database returns for the query; there is no fixed
example data. Shape:
```text
status        "success" | "no_matches" | "not_available"
totalMatches  live count of matching rows
results       [{ name, category, location, url, description, verified }]
tier          "public"
```
When Supabase is not configured or the query fails, the tool returns
`{ "status": "not_available", "reason": "..." }` and no listings.

## 4. Operational Guardrails
- **Zero Fabrication:** Agents must never invent email addresses, phone numbers, or contact names not present in the verified result.
- **Quota & Formatting:** Always limit results to between 3 and 10 entries per turn to avoid message bloating.
