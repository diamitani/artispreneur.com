/**
 * Vercel Passport & Agent Identity Layer
 * Reference: https://vercel.com/passport & https://vercel.com/security
 */

export interface AgentPassport {
  agentId: string;
  tenantId: string;
  roles: string[];
  allowedScopes: string[];
  issuedAt: number;
}

export function createAgentPassport(agentId: string, tenantId: string, roles: string[] = ["member"]): AgentPassport {
  const allowedScopes = roles.includes("admin")
    ? ["read:*", "write:*", "execute:tools", "workflow:trigger"]
    : ["read:public", "read:tenant", "execute:safe_tools"];

  return {
    agentId,
    tenantId,
    roles,
    allowedScopes,
    issuedAt: Date.now(),
  };
}

export function assertScope(passport: AgentPassport, requiredScope: string): void {
  const hasWildcard = passport.allowedScopes.includes("read:*") || passport.allowedScopes.includes("write:*");
  if (!hasWildcard && !passport.allowedScopes.includes(requiredScope)) {
    throw new Error(`Passport Access Denied: Missing required scope '${requiredScope}'`);
  }
}
