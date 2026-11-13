/** Kept separate so edge-safe metadata routes don't import the server-only MCP handler. */
export const ACCOUNT_MCP_PATH = "/mcp/account";
/** The unified mixed-auth MCP endpoint: public tools anonymous, account tools per-tool OAuth. */
export const UNIFIED_MCP_PATH = "/mcp";

/**
 * RFC 9728 metadata is served for BOTH MCP servers:
 * /.well-known/oauth-protected-resource/mcp (unified, mixed semantics) and
 * /.well-known/oauth-protected-resource/mcp/account (account-only).
 *
 * SUPERSEDED (coordinator-approved, ChatGPT whole-app sprint 2026-11-12):
 * the old constraint that "public /mcp must never appear OAuth-protected"
 * no longer holds. Auth is per-tool on the unified endpoint, so anonymous
 * public calls still work; the /mcp metadata document is what lets ChatGPT
 * discover OAuth for the account tools on the same endpoint. WS5 updates
 * the metadata-scoping test pin with this justification.
 */
export function servesProtectedResourceMetadata(path: string[] | undefined): boolean {
  const joined = `/${(path ?? []).join("/")}`;
  return joined === ACCOUNT_MCP_PATH || joined === UNIFIED_MCP_PATH;
}
