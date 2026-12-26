/** One JSON call to the roster API. Resolves to an error sentence, or the data. */
export async function rosterCall<T = object>(path: string, method: "POST" | "PATCH" | "DELETE", body?: unknown): Promise<{ data: T } | { error: string }> {
  try {
    const res = await fetch(path, {
      method,
      ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) return { error: data?.error ?? "Something went wrong. Please try again." };
    return { data: data as T };
  } catch {
    return { error: "We couldn't reach Artispreneur. Check your connection and try again." };
  }
}
