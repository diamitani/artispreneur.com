import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createGateway } from "@ai-sdk/gateway";
import type { UserKey } from "./user-key";
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434/v1";

export function createOllamaModel(modelName = "claude-coder") {
  const ollama = createOpenAI({
    baseURL: OLLAMA_BASE_URL,
    apiKey: "ollama",
  });
  return ollama(modelName);
}

export function userModel(credential: UserKey) {
  return credential.provider === "google"
    ? createGoogleGenerativeAI({ apiKey: credential.key })("gemini-2.5-flash")
    : createOpenAI({ apiKey: credential.key })("gpt-4o-mini");
}
export function paidModel(model: string) {
  const provider = process.env.AI_PROVIDER?.toLowerCase().trim();
  const key = process.env.AI_GATEWAY_API_KEY;
  if (provider === "ollama" || (!key && !process.env.VERCEL)) {
    const localModelName = process.env.OLLAMA_MODEL?.trim() || "claude-coder";
    return createOllamaModel(localModelName);
  }
  if (!key) throw new Error("model_not_configured");
  return createGateway({ apiKey: key })(model);
}
/** Never echo SDK error messages/response bodies: they can contain key-bearing URLs. */
export function providerError(error: unknown): { status: number; message: string } {
  const status = error && typeof error === "object" && "statusCode" in error
    ? Number(error.statusCode) : 0;
  if (status === 429) return { status: 429, message: "Your AI provider's quota or rate limit was reached. Wait and retry, or check your provider dashboard. We did not switch to Artispreneur credits." };
  if (status === 401 || status === 403) return { status: 422, message: "Your AI provider rejected this key or its permissions. Replace the key in Settings. We did not switch to Artispreneur credits." };
  return { status: 502, message: "Your AI provider could not complete the request. Check your key, model access and region, then retry. We did not switch to Artispreneur credits." };
}
