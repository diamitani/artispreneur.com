import { encodeByokConsent, decodeByokConsent, type ByokContextMode } from "./ai/byok-consent";
/**
 * Multi-provider BYOK (migration 032, public.user_api_keys).
 *
 * One encrypted key per (user, provider). Encryption is the existing
 * AES-256-GCM envelope (lib/ai/key-crypto.ts, BYOK_ENCRYPTION_KEY as 64 hex
 * chars). When that env var is missing the API refuses storage with a clear
 * error — a key is NEVER stored in plaintext, never returned to the client
 * after save (last4 only), and never logged.
 *
 * This coexists with the legacy single-key store (lib/ai/user-key.ts,
 * google/openai/xai). Chat prefers a key from this store, then falls back
 * to the legacy one.
 */
import "server-only";
import { createServiceClient } from "./supabase/server";
import { decryptKey, encryptKey } from "./ai/key-crypto";
import { isIpLiteral, isPrivateOrReservedHost, validateByokBaseUrl } from "./byok-url";
import { createOpenAI } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";

export { validateByokBaseUrl } from "./byok-url";
export type { ByokUrlValidation } from "./byok-url";

export const BYOK_PROVIDERS = [
  {
    id: "gemini",
    label: "Google Gemini (AI Studio)",
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
    defaultModel: "gemini-2.5-flash",
    free: true,
    keyUrl: "https://aistudio.google.com/apikey",
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    baseURL: "https://openrouter.ai/api/v1",
    defaultModel: "meta-llama/llama-3.3-70b-instruct:free",
    free: true,
    keyUrl: "https://openrouter.ai/keys",
  },
  {
    id: "groq",
    label: "Groq",
    baseURL: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.3-70b-versatile",
    free: true,
    keyUrl: "https://console.groq.com/keys",
  },
  {
    id: "together",
    label: "Together AI",
    baseURL: "https://api.together.xyz/v1",
    defaultModel: "meta-llama/Llama-3.3-70B-Instruct-Turbo-Free",
    free: true,
    keyUrl: "https://api.together.ai/settings/api-keys",
  },
  {
    id: "mistral",
    label: "Mistral AI",
    baseURL: "https://api.mistral.ai/v1",
    defaultModel: "mistral-small-latest",
    free: true,
    keyUrl: "https://console.mistral.ai/api-keys",
  },
  {
    id: "openai",
    label: "OpenAI",
    baseURL: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    free: false,
    keyUrl: "https://platform.openai.com/api-keys",
  },
  {
    id: "ollama",
    label: "Ollama (your own machine / tunnel)",
    baseURL: "http://localhost:11434/v1",
    defaultModel: "llama3.1",
    free: true,
    keyUrl: "https://ollama.com/download",
  },
] as const;

export type ByokProviderId = (typeof BYOK_PROVIDERS)[number]["id"];

export function byokProvider(id: unknown): (typeof BYOK_PROVIDERS)[number] | null {
  return BYOK_PROVIDERS.find((p) => p.id === id) ?? null;
}

export function byokEncryptionConfigured(): boolean {
  return /^[a-f0-9]{64}$/i.test(process.env.BYOK_ENCRYPTION_KEY ?? "");
}

export interface ByokKeyMeta {
  provider: ByokProviderId;
  last4: string;
  model: string | null;
  baseUrl: string | null;
  updatedAt: string;
}

export interface ByokKeySecret extends ByokKeyMeta {
  key: string;
  contextMode?: ByokContextMode;
}

const TABLE = "user_api_keys";

/** Metadata for every saved key (never the keys themselves). */
export async function listByokKeys(userId: string): Promise<ByokKeyMeta[]> {
  const { data, error } = await createServiceClient()
    .from(TABLE)
    .select("provider,key_last4,base_url,model,updated_at")
    .eq("user_id", userId);
  if (error) throw new Error("byok_store_unavailable");
  return (data ?? [])
    .filter((r) => byokProvider(r.provider))
    .map((r) => ({
      provider: r.provider as ByokProviderId,
      last4: String(r.key_last4 ?? ""),
      model: (r.model as string | null) ?? null,
      baseUrl: (r.base_url as string | null) ?? null,
      updatedAt: String(r.updated_at ?? ""),
    }));
}

export async function saveByokKey(
  userId: string,
  provider: ByokProviderId,
  key: string,
  opts: { model?: string | null; baseUrl?: string | null; contextMode?: ByokContextMode } = {},
): Promise<void> {
  if (!byokEncryptionConfigured()) throw new Error("byok_encryption_not_configured");
  const ciphertext = encryptKey(encodeByokConsent(key, opts.contextMode ?? "restricted"), userId, provider);
  const { error } = await createServiceClient()
    .from(TABLE)
    .upsert(
      {
        user_id: userId,
        provider,
        encrypted_key: ciphertext,
        key_last4: key.slice(-4),
        base_url: opts.baseUrl ?? null,
        model: opts.model ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,provider" },
    );
  if (error) throw new Error("byok_store_unavailable");
}

export async function deleteByokKey(userId: string, provider: ByokProviderId): Promise<void> {
  const { error } = await createServiceClient()
    .from(TABLE)
    .delete()
    .eq("user_id", userId)
    .eq("provider", provider);
  if (error) throw new Error("byok_store_unavailable");
}

async function getByokKey(userId: string, provider: ByokProviderId): Promise<ByokKeySecret | null> {
  const { data, error } = await createServiceClient()
    .from(TABLE)
    .select("provider,encrypted_key,key_last4,base_url,model,updated_at")
    .eq("user_id", userId)
    .eq("provider", provider)
    .maybeSingle();
  if (error) throw new Error("byok_store_unavailable");
  if (!data) return null;
  return {
    provider,
    ...decodeByokConsent(decryptKey(String(data.encrypted_key), userId, provider)),
    last4: String(data.key_last4 ?? ""),
    model: (data.model as string | null) ?? null,
    baseUrl: (data.base_url as string | null) ?? null,
    updatedAt: String(data.updated_at ?? ""),
  };
}

/** Priority order when an artist saved several keys: free pools first. */
const PREFERENCE: ByokProviderId[] = ["gemini", "openrouter", "groq", "together", "mistral", "ollama", "openai"];

/** The artist's preferred saved key, decrypted, or null. Throws on store errors. */
export async function getPreferredByokKey(userId: string): Promise<ByokKeySecret | null> {
  const metas = await listByokKeys(userId);
  if (metas.length === 0) return null;
  const first = PREFERENCE.find((p) => metas.some((m) => m.provider === p)) ?? metas[0].provider;
  return getByokKey(userId, first);
}

export function byokModelId(secret: ByokKeySecret): string {
  const def = byokProvider(secret.provider);
  return secret.model || def?.defaultModel || "gpt-4o-mini";
}

/** Build an AI SDK model for a saved key via its OpenAI-compatible endpoint. */
export function buildByokModel(secret: ByokKeySecret): { model: LanguageModel; modelId: string } {
  const def = byokProvider(secret.provider);
  const modelId = byokModelId(secret);
  // Defense in depth (F6): a stored base URL that fails the SSRF policy
  // (e.g. a row saved before the guard shipped) is ignored in favor of
  // the provider's canonical endpoint — never fetched server-side.
  const custom = secret.baseUrl ? validateByokBaseUrl(secret.baseUrl, secret.provider) : null;
  const client = createOpenAI({
    name: secret.provider,
    baseURL: (custom?.ok ? custom.url : null) || def?.baseURL || "https://api.openai.com/v1",
    // Ollama ignores its key; every other provider needs one. Never log this.
    apiKey: secret.key || "ollama",
  });
  return { model: client.chat(modelId), modelId: `${secret.provider}/${modelId}` };
}

/**
 * Best-effort DNS pre-check for a DNS-named host: true when ANY resolved
 * address is private/loopback/link-local. Uses only the Node builtin
 * resolver (no new dependency). Limitation, stated honestly: fetch()
 * re-resolves the name afterwards, so a fast-flipping DNS record
 * (rebinding / TOCTOU) can still slip past — fully closing that needs
 * IP-pinned fetches, which fetch() cannot express. A lookup failure
 * does not block: the subsequent fetch resolves through the same
 * system resolver and fails generically if the name does not resolve.
 */
async function hostnameResolvesToPrivate(hostname: string): Promise<boolean> {
  try {
    const { lookup } = await import("node:dns/promises");
    const records = await lookup(hostname, { all: true, verbatim: true });
    return records.some((r) => isPrivateOrReservedHost(r.address));
  } catch {
    return false;
  }
}

/** Single generic failure verdict — upstream detail never leaves the server. */
const TEST_FAILED_MESSAGE = "Key test failed. Check the key and the provider address, then try again.";

/**
 * Validate a key with the cheapest possible call: GET {base}/models.
 * No generation, no token spend. Returns a plain verdict, never the key.
 *
 * SSRF posture (F6): the target must pass validateByokBaseUrl (https-only
 * remote hosts, private/loopback/link-local literals rejected, http
 * loopback allowed only for Ollama); DNS names get the best-effort
 * resolution pre-check above; redirects are never followed (a public
 * URL could bounce to a private one); the call is timeout-bounded; and
 * the verdict is a generic ok/fail — upstream status and body are never
 * returned, so the endpoint is no longer a status oracle.
 */
export async function testByokKey(
  provider: ByokProviderId,
  key: string,
  baseUrl?: string | null,
): Promise<{ ok: boolean; message: string }> {
  const def = byokProvider(provider);
  if (!def) return { ok: false, message: "Unknown provider." };
  const hasCustomBase = typeof baseUrl === "string" && baseUrl.trim() !== "";
  const validation = validateByokBaseUrl(hasCustomBase ? baseUrl : def.baseURL, provider);
  if (!validation.ok) {
    return {
      ok: false,
      message:
        provider === "ollama"
          ? "That provider address is not allowed. Use a localhost Ollama address or a public https tunnel URL."
          : "That provider address is not allowed. Use the provider's public https address.",
    };
  }
  const base = validation.url;
  const host = new URL(base).hostname;
  if (!isIpLiteral(host) && (await hostnameResolvesToPrivate(host))) {
    return { ok: false, message: "That provider address is not allowed. Use the provider's public https address." };
  }
  try {
    const res = await fetch(`${base.replace(/\/$/, "")}/models`, {
      headers: key ? { Authorization: `Bearer ${key}` } : {},
      signal: AbortSignal.timeout(8000),
      redirect: "manual",
    });
    // Drain nothing, trust nothing: the body is never read or returned,
    // and every non-2xx (including a 3xx we refuse to follow) collapses
    // to the same generic failure.
    if (res.ok) return { ok: true, message: "Key works. The provider accepted it." };
    return { ok: false, message: TEST_FAILED_MESSAGE };
  } catch {
    return {
      ok: false,
      message:
        provider === "ollama"
          ? "Key test failed. A localhost Ollama address only works from our server through a tunnel URL (see the guide)."
          : TEST_FAILED_MESSAGE,
    };
  }
}
