# Tool Specification: `composio_integration`

**Identifier:** `composio_integration`  
**Runtime:** LangChain (`@langchain/core/tools`) / Composio MCP  
**Source Code:** [`agents/langchain/tools.ts:composioIntegrationTool`](file:///Users/patmini/artispreneur.com/agents/langchain/tools.ts#L200)  
**Authorized Consumers:** `brand-strategist`, `content-producer`, `pr-manager`, `outreach-manager`

---

## 1. Description
Connects the agent ecosystem to the Composio MCP multi-tool bridge, providing OAuth-secured actions across Spotify for Artists, Canva, YouTube, SoundCloud, Instagram, TikTok, X (Twitter), Apple Music, and Google Drive.

## 2. Input Schema (Zod)
```typescript
z.object({
  integration: z.enum([
    "composio",
    "canva",
    "spotify",
    "youtube",
    "soundcloud",
    "instagram",
    "tiktok",
    "x",
    "apple_music",
    "pandora",
    "dsp",
    "drive"
  ]),
  action: z.string().describe("The action to execute, e.g., 'upload_video', 'create_folder', 'schedule_post'"),
  parameters: z.record(z.string(), z.any()).optional().describe("Parameters for the target action"),
})
```

## 3. Operational Guardrails
- **Human Approval for Public Broadcasts:** Any action that posts directly to a live public account (Instagram, TikTok, X, YouTube) requires user verification before submission.
- **Credential Isolation:** Never expose OAuth refresh tokens, secrets, or API keys in agent outputs or client bundles.
