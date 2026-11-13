/** OAuth discovery for the MCP servers. Supabase Auth (OAuth 2.1 server) issues the tokens. */
import { ACCOUNT_MCP_PATH } from "./account-path";

/** Scopes advertised in protected-resource metadata and on every oauth2 tool. Do not invent new scopes. */
export const OAUTH_SCOPES = ["openid", "email", "profile"] as const;

export function authServerIssuer(): string | null {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  return url ? `${url}/auth/v1` : null;
}

/**
 * RFC 9728 protected resource metadata for one MCP server.
 * resourcePath defaults to /mcp/account (the original account-only server);
 * pass "/mcp" for the unified mixed-auth endpoint, whose document carries
 * the same authorization server and scopes with mixed per-tool semantics.
 */
export function protectedResourceMetadata(origin: string, resourcePath: string = ACCOUNT_MCP_PATH) {
  const issuer = authServerIssuer();
  return {
    resource: `${origin}${resourcePath}`,
    authorization_servers: issuer ? [issuer] : [],
    scopes_supported: [...OAUTH_SCOPES],
    bearer_methods_supported: ["header"],
    resource_name: "Artispreneur",
    resource_documentation: `${origin}/developers`,
  };
}
