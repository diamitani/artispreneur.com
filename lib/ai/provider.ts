import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createXai } from "@ai-sdk/xai";
import { createOpenAI } from "@ai-sdk/openai";
import { createGateway } from "@ai-sdk/gateway";
import type { UserKey } from "./user-key";
export function userModelId(credential: UserKey): string {
 if (credential.provider === "xai") return process.env.ARTISPRENEUR_XAI_MODEL ?? "grok-4.7";
 return credential.provider === "google" ? "gemini-2.5-flash" : "gpt-4o-mini";
}
export function userModel(credential: UserKey) {
 if (credential.provider === "xai") return createXai({apiKey:credential.key}).responses(userModelId(credential));
 return credential.provider === "google"
 ? createGoogleGenerativeAI({apiKey:credential.key})(userModelId(credential))
 : createOpenAI({apiKey:credential.key})(userModelId(credential));
}
export function paidModel(model: string) {
  const key = process.env.AI_GATEWAY_API_KEY;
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
