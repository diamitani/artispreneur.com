export function isActiveConnection(status: string | null | undefined): boolean {
  return status?.trim().toUpperCase() === "ACTIVE";
}

/** A failed or expired duplicate must not hide an active account for the same app. */
export function preferredAccountsByToolkit<T extends { toolkit_slug: string; status: string }>(accounts: T[]): Map<string, T> {
  const selected = new Map<string, T>();
  for (const account of accounts) {
    const slug = account.toolkit_slug.toLowerCase();
    const existing = selected.get(slug);
    if (!existing || (!isActiveConnection(existing.status) && isActiveConnection(account.status))) {
      selected.set(slug, account);
    }
  }
  return selected;
}

export function connectionStatusLabel(status: string | null | undefined): string {
  if (isActiveConnection(status)) return "Connected";
  return status ? `Not active · ${status.toLowerCase()}` : "Status unknown";
}
