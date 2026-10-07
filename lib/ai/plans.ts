/** New plans are separate from legacy All-Access / Label seat subscriptions. */
export const AI_PLANS = {
  "ai-regular": { name: "Regular AI", amountCents: 1999, dailyTokens: 500000 },
  "ai-unlimited": { name: "Unlimited AI", amountCents: 19900, dailyTokens: 5000000 },
} as const;
export type AiPlan = keyof typeof AI_PLANS;
export function isAiPlan(value: unknown): value is AiPlan { return value === "ai-regular" || value === "ai-unlimited"; }
