/**
 * WS9-B: The MLC Public Search API client. This is the ONE true read API
 * connector in the registry set (plan 3.1). Read only: the MLC API has no
 * write endpoints and this client exposes none.
 *
 * Env driven: MLC_API_BASE_URL plus MLC_API_KEY (or MLC_API_TOKEN).
 * When credentials are unset the route reports "lookup not configured"
 * and returns no data. Results are never fabricated.
 * Enrollment is through The MLC Data Access Hub (Patrick tap).
 */
import type { Citation, Registration } from "./types";

export interface MlcConfig {
  baseUrl: string | null;
  apiKey: string | null;
}

export function mlcConfigFromEnv(env: Record<string, string | undefined>): MlcConfig {
  return {
    baseUrl: env.MLC_API_BASE_URL ?? null,
    apiKey: env.MLC_API_KEY ?? env.MLC_API_TOKEN ?? null,
  };
}

export function mlcConfigured(config: MlcConfig): boolean {
  return Boolean(config.baseUrl && config.apiKey);
}

export type MlcLookupResult =
  | { state: "not_configured"; message: string }
  | { state: "found" | "missing"; registration: Registration }
  | { state: "error"; message: string };

export interface MlcWorkRecord {
  title?: string;
  iswc?: string;
  writers?: string[];
}

/**
 * Look up one work at The MLC. fetchImpl is injected for tests.
 * On any failure the state is error or not_configured, never a guess.
 */
export async function lookupMlcWork(
  config: MlcConfig,
  input: { workKey: string; title: string; iswc?: string | null },
  fetchImpl: typeof fetch = fetch,
  today: string = new Date().toISOString().slice(0, 10),
): Promise<MlcLookupResult> {
  if (!mlcConfigured(config)) {
    return {
      state: "not_configured",
      message: "MLC lookup not configured. Enroll in The MLC Data Access Hub and set MLC_API_BASE_URL and MLC_API_KEY.",
    };
  }
  try {
    const url = new URL("/works/search", config.baseUrl as string);
    url.searchParams.set("title", input.title);
    if (input.iswc) url.searchParams.set("iswc", input.iswc);
    const res = await fetchImpl(url.toString(), {
      headers: { Authorization: `Bearer ${config.apiKey}`, Accept: "application/json" },
    });
    if (!res.ok) return { state: "error", message: `MLC API returned ${res.status}.` };
    const body = (await res.json()) as { works?: MlcWorkRecord[]; results?: MlcWorkRecord[] };
    const works = body.works ?? body.results ?? [];
    const citation: Citation = {
      source: "The MLC Public Search API",
      url: url.toString(),
      lookupDate: today,
    };
    const found = works.length > 0;
    return {
      state: found ? "found" : "missing",
      registration: {
        workKey: input.workKey,
        registry: "mlc",
        status: found ? "registered" : "missing",
        source: "mlc_api",
        lookupDate: today,
        citation,
        externalRef: found && works[0].iswc ? works[0].iswc : null,
      },
    };
  } catch (err) {
    return { state: "error", message: err instanceof Error ? err.message : "MLC lookup failed." };
  }
}
