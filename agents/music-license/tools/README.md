# Tools — none

This agent is a no-tool text worker: `allowedTools: []` in `manifest.json`.
It writes a review draft and nothing else. It cannot save, send, publish,
spend, or delete anything, so there is nothing to gate behind approval.

When this agent gains a tool, add one file per tool here
(`<tool-name>.ts`, a single typed AI SDK `tool()` with a zod schema),
list it in `allowedTools`, and list it in `needsApproval` if it writes,
publishes, spends, sends, or deletes.
