/** Ownership decisions must come from the server's authenticated user and stored mapping. */
export type ConnectAccess = { allowed: true } | { allowed: false; status: number; error: string };
export function connectAccess(userId: string | null, ownerId: string | null, sourceFailed = false): ConnectAccess {
  if (!userId) return { allowed: false, status: 401, error: "Authentication required." };
  if (sourceFailed) return { allowed: false, status: 503, error: "Connected account ownership is unavailable." };
  if (!ownerId || ownerId !== userId) return { allowed: false, status: 403, error: "Connected account access denied." };
  return { allowed: true };
}
