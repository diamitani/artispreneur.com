# Tool Specification: `delegate_sub_agent`

**Identifier:** `delegate_sub_agent`  
**Runtime:** LangChain (`@langchain/core/tools`)  
**Source Code:** [`agents/langchain/tools.ts:delegateSubAgentTool`](file:///Users/patmini/artispreneur.com/agents/langchain/tools.ts#L162)  
**Authorized Consumers:** `artist-success-orchestrator` (Artie)

---

## 1. Description
The core inter-agent dispatch bus. Allows the Master Orchestrator to route specialized tasks and scoped artist context to one of the 11 vertical sub-agents.

## 2. Input Schema (Zod)
```typescript
z.object({
  subAgentId: z.enum([
    "epk-builder",
    "pr-manager",
    "booking-manager",
    "distribution-manager",
    "finance-manager",
    "contracts-agent",
    "legal-business-setup-agent",
    "brand-strategist",
    "content-producer",
    "outreach-manager",
    "career-strategist",
  ]),
  task: z.string().describe("Specific vertical task for the specialist."),
  context: z.record(z.string(), z.any()).optional().describe("Durable artist context and parameters."),
})
```

## 3. Return Payload Example
```json
{
  "status": "delegated",
  "delegatedTo": "epk-builder",
  "taskSummary": "Assemble one-sheet EPK with focus track 'Late Nights'",
  "contextProvided": true,
  "guidance": "Handoff complete. epk-builder will execute the vertical task and return structured output."
}
```

## 4. Operational Guardrails
- **Minimal Context Rule:** The orchestrator must forward *only* the specific fields the specialist needs—never dump the entire global database or conversation history into the handoff payload.
- **Synthesized Return:** When the sub-agent completes the task, the orchestrator translates the output into conversational plain English with one unified next action.
