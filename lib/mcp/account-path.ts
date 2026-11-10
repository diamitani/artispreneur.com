/** Kept separate so edge-safe metadata routes don't import the server-only MCP handler. */
export const ACCOUNT_MCP_PATH = "/mcp/account";

/**
 * RFC 9728 metadata is served only for the OAuth-protected account server
 * (/.well-known/oauth-protected-resource/mcp/account). The public /mcp server
 * needs no auth, so neither the root document nor the /mcp variant may exist:
 * MCP clients probe both for https://www.artispreneur.com/mcp and would
 * otherwise treat the public server as OAuth-protected.
 */
export function servesProtectedResourceMetadata(path: string[] | undefined): boolean {
  return `/${(path ?? []).join("/")}` === ACCOUNT_MCP_PATH;
}
