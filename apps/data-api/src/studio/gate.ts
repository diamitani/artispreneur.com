/**
 * Who may open which agent. Runs before any request or WebSocket reaches a
 * Durable Object:
 *   - only the StudioAgent class is reachable from the browser (the run
 *     agents and the rate limiter are not)
 *   - a valid Studio token is required (paid plan, not expired, signed)
 *   - the instance name must be "<token's user>.<a real agent slug>", so an
 *     artist can only ever open their own agents
 */
import { getStudioAgent } from "./catalog";
import { parseInstanceName, verifyStudioToken, type StudioClaims } from "./session";

export const BROWSER_AGENT_BINDINGS = new Set(["StudioAgent"]);

export function tokenFrom(request: Request): string | null {
  const url = new URL(request.url);
  const q = url.searchParams.get("token");
  if (q) return q;
  const auth = request.headers.get("authorization");
  return auth?.match(/^Bearer\s+(.+)$/i)?.[1] ?? null;
}

const deny = (status: number, error: string) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

export async function authorizeAgentRoute(
  request: Request,
  route: { className: string; name: string },
  secret: string | undefined,
): Promise<Response | void> {
  if (!BROWSER_AGENT_BINDINGS.has(route.className)) return deny(404, "not_found");
  const verified = await verifyStudioToken(tokenFrom(request), secret);
  if (!verified.ok) return deny(verified.reason === "studio_not_configured" ? 503 : 401, verified.reason);
  const parsed = parseInstanceName(decodeURIComponent(route.name));
  if (!parsed || parsed.sub !== verified.claims.sub) return deny(403, "not_your_agent");
  if (!getStudioAgent(parsed.slug)) return deny(404, "unknown_agent");
}

export async function claimsFrom(request: Request, secret: string | undefined): Promise<StudioClaims | Response> {
  const verified = await verifyStudioToken(tokenFrom(request), secret);
  if (!verified.ok) return deny(verified.reason === "studio_not_configured" ? 503 : 401, verified.reason);
  return verified.claims;
}
