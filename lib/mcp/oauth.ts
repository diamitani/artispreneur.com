/** OAuth discovery for the account MCP. Supabase Auth (OAuth 2.1 server) issues the tokens. */
import { ACCOUNT_MCP_PATH } from "./account-path";

export function authServerIssuer(): string | null {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  return url ? `${url}/auth/v1` : null;
}

/** RFC 9728 protected resource metadata for /mcp/account. */
export function protectedResourceMetadata(origin: string) {
  const issuer = authServerIssuer();
  return {
    resource: `${origin}${ACCOUNT_MCP_PATH}`,
    authorization_servers: issuer ? [issuer] : [],
    scopes_supported: ["openid", "email", "profile"],
    bearer_methods_supported: ["header"],
    resource_name: "Artispreneur",
    resource_documentation: `${origin}/developers`,
  };
}
