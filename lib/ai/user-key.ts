import { decodeByokConsent, encodeByokConsent, type ByokContextMode } from "./byok-consent";
import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import { decryptKey, encryptKey } from "./key-crypto";
export type ByokProvider = "google" | "openai" | "xai" | "openrouter" | "groq" | "ollama";
export interface UserKey { provider: ByokProvider; key: string; contextMode?: ByokContextMode }
const PROVIDERS: readonly ByokProvider[] = ["google", "openai", "xai", "openrouter", "groq", "ollama"];
export function validProvider(value: unknown): value is ByokProvider { return typeof value === "string" && (PROVIDERS as readonly string[]).includes(value); }
export async function getUserKey(userId: string): Promise<UserKey | null> {
  if (process.env.ARTISPRENEUR_BYOK_ENABLED !== "true") return null;
  const { data, error } = await createServiceClient().from("user_ai_keys")
    .select("provider,ciphertext").eq("user_id", userId).maybeSingle();
  // Store failure is NOT no-key: never fall back to our key after a failed read.
  if (error) throw new Error("byok_store_unavailable");
  if (!data) return null;
  if (!validProvider(data.provider)) throw new Error("invalid_byok_provider");
  return { provider: data.provider, ...decodeByokConsent(decryptKey(data.ciphertext, userId, data.provider)) };
}
export async function saveUserKey(userId: string, provider: ByokProvider, key: string, contextMode: ByokContextMode = "restricted"): Promise<void> {
  const ciphertext = encryptKey(encodeByokConsent(key, contextMode), userId, provider);
  const { error } = await createServiceClient().from("user_ai_keys").upsert({
    user_id: userId, provider, ciphertext, updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  if (error) throw new Error("byok_store_unavailable");
}
export async function deleteUserKey(userId: string): Promise<void> {
  const { error } = await createServiceClient().from("user_ai_keys").delete().eq("user_id", userId);
  if (error) throw new Error("byok_store_unavailable");
}
