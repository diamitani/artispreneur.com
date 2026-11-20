export const FREE_PROVIDER_GUIDES = [
  {
    id: "groq", name: "Groq: simple free developer start", setup: "https://console.groq.com/keys",
    summary: "A $0 Free plan for building and testing. Select an available model within your organization's free-plan limits; the paid Developer plan is separate.",
    steps: ["Create a GroqCloud account and keep the Free plan selected. Do not upgrade unless you accept token charges.", "Open API Keys and create a key. Copy it into Artispreneur Settings > Your AI keys, choose Groq, review consent, and save.", "Start a new non-sensitive chat. Current default: openai/gpt-oss-20b. Check the model is available to your account; saving or listing models is not an inference test."],
    limits: "Organization-level request and token quotas vary by model and account. Check your account Limits page. This is for limited use, not guaranteed production capacity.",
    privacy: "Groq says inference content is not retained by default. Safety/reliability logs can contain inputs and outputs for up to 30 days, unless a longer legal hold applies; Data Controls offers zero data retention. Artie keeps Groq BYOK in restricted non-sensitive mode: current message and public web only, no automatic private artist context.",
    sources: [{ label: "Free and paid plans", url: "https://console.groq.com/settings/billing/plans" }, { label: "Rate limits", url: "https://console.groq.com/docs/rate-limits" }, { label: "Data handling", url: "https://console.groq.com/docs/your-data" }],
  },
  {
    id: "openrouter", name: "OpenRouter: try different free models", setup: "https://openrouter.ai/keys",
    summary: "One developer key for a changing selection of free models. Artie's new-key default is openrouter/free, which selects an available free model; you can select a :free model yourself.",
    steps: ["Create an OpenRouter account and open Keys. Create a key and keep it private.", "In OpenRouter privacy settings, review free-model provider training and logging choices. Opting out of training may reduce which providers are available.", "In Artispreneur Settings > Your AI keys, choose OpenRouter, paste the key, review consent, and save. Leave Model blank for openrouter/free or choose an explicit :free model. Paid model IDs can charge your OpenRouter balance."],
    limits: "Current free-model caps are 20 requests/minute and 50/day when fewer than 10 credits have been purchased. The higher 1,000/day tier requires a credit purchase; it is not a free benefit. Availability and account restrictions can change; no successful request is guaranteed.",
    privacy: "OpenRouter says it does not train on inputs or outputs, but downstream providers have different retention/training policies. Artie keeps OpenRouter in restricted non-sensitive mode even when you have paid credits: current message and public web only, with no automatic history, profile, roadmap, memory, uploads or connected apps.",
    sources: [{ label: "Free router", url: "https://openrouter.ai/docs/guides/routing/routers/free-router" }, { label: "Free-model limits", url: "https://openrouter.ai/docs/api_reference/limits" }, { label: "Provider privacy", url: "https://openrouter.ai/docs/guides/privacy/provider-logging" }, { label: "OpenRouter privacy", url: "https://openrouter.ai/privacy" }],
  },
] as const;
