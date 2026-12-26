/**
 * Roster feature switches. Both are off unless set to exactly "true" in the
 * environment, and turning them on is Patrick's call:
 *   ROSTER_WORKSPACE_ENABLED  the roster workspace, with 3 pilot seats per account
 *   LABEL_CHECKOUT_ENABLED    selling Label seats (needs the workspace switch too)
 */
type Env = Record<string, string | undefined>;

export function rosterEnabled(env: Env = process.env): boolean {
  return env.ROSTER_WORKSPACE_ENABLED?.trim() === "true";
}

export function labelCheckoutEnabled(env: Env = process.env): boolean {
  return rosterEnabled(env) && env.LABEL_CHECKOUT_ENABLED?.trim() === "true";
}
