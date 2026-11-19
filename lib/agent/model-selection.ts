// Catalog verified against https://vercel.com/ai-gateway/models on 2026-11-18.
// Listing is not proof of account access. Manual paid selection stays disabled
// until a separate, operator-reviewed allowlist and credits flag are configured.
export const CHAT_MODELS = [
  { id: "google/gemini-3.8-flash", label: "Gemini 3.8 Flash · lower cost", inputUsdPerMillion: 0.75, outputUsdPerMillion: 3.75 },
  { id: "openai/gpt-6.2-sol", label: "GPT-6.2 Sol" },
  { id: "anthropic/claude-sonnet-5.5", label: "Claude Sonnet 5.5" },
  { id: "google/gemini-4-hydrogen", label: "Gemini 4 Hydrogen" },
  { id: "google/gemini-4-argon", label: "Gemini 4 Argon" },
  { id: "google/gemini-4-carbon", label: "Gemini 4 Carbon" },
  { id: "google/gemini-4-neon", label: "Gemini 4 Neon" },
  { id: "anthropic/claude-opus-5.5", label: "Claude Opus 5.5" },
] as const;

export function configuredChatModels(raw = process.env.ARTISPRENEUR_SELECTABLE_MODELS ?? "") {
  const configured = new Set(raw.split(",").map((id) => id.trim()).filter(Boolean));
  return CHAT_MODELS.filter((model) => configured.has(model.id));
}

export function selectedChatModel(value: unknown): string | null {
  if (value == null || value === "auto") return null;
  if (typeof value !== "string" || !CHAT_MODELS.some((model) => model.id === value)) {
    throw new Error("Unknown model. Choose a model from the picker.");
  }
  return value;
}
