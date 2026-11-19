# Model and connection status, 2026-11-18

User-authorized policy: built-in Gemini4+, no older Gemini. Owner's Gemini key is PERSONAL TESTING ONLY, never a shared user key. Shared free pool uses explicit OpenRouter :free allowlist; no paid fallback. Missing/limited free capacity fails closed.

Vercel catalog lists Gemini4 Hydrogen, Argon, Carbon and Neon. No Gemini8 listed. Sources: https://ai-gateway.vercel.sh/v1/models and https://vercel.com/ai-gateway/models/labs/google . Direct Google docs show Gemini4 model IDs and OpenAI-compatible endpoint: https://ai.google.dev/gemini-api/docs/models and https://ai.google.dev/gemini-api/docs/openai . Catalog availability does not prove account entitlement. No paid generation test was run.

Paid picker lists4 variants behind existing operator allowlist AND credits-enabled gates. Nothing enables sales, paid access or a provider spend limit. Old Gemini gateway configuration is rejected before SDK dispatch, not silently replaced. BYOK saved custom model choices remain user-controlled; new Gemini setups default to4 Hydrogen with quota/charges disclosed. No stored key or model record was modified.

Existing encrypted multi-key setup supports Gemini, OpenRouter, Groq, Together, Mistral, OpenAI and Ollama. Custom OpenAI-compatible endpoint/model fields can use documented Vercel Gateway or xAI endpoints, selected explicitly by the key owner. Native Anthropic is not supported by this adapter. OpenAI-compatible does not mean every API feature is supported; validate provider/model access before use. Source: https://vercel.com/docs/ai-gateway/openai-compat and https://docs.x.ai/docs/api-reference .

Composio app connections are separate from model credentials. No blanket consumer-subscription OAuth is invented. User-provider identity, privacy, quota and action grants remain required. No new provider-ID database constraint/migration applied; no personal key installed into user routes. Personal-testing generation awaits a cost limit if not demonstrably free.

Tests: complete npm test and TypeScript passed; added floor/isolation tests and live public catalog reads. Two extra pre-existing tests outside npm test fail for unrelated stale assumptions (annual All-Access copy and incomplete router MCP tool inventory). Not counted as passing and not altered by this change. No provider inference, key-save, or new OAuth end-to-end result is claimed.
