/** Strict role check for an authenticated product user. Email is never authority here. */
export function hasVerifiedAdminRole(userId: string | null | undefined, profile: {user_id?: string; role?: string} | null | undefined, queryFailed = false): boolean {
  return Boolean(userId && !queryFailed && profile?.user_id === userId && profile.role === "admin");
}
