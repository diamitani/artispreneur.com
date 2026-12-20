/** Normalization for Talent Index imports and matching. Pure functions. */

export function normalizeName(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function normalizeEmail(value: string | null | undefined): string | null {
  const v = (value ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return null;
  return v;
}

export function normalizePhone(value: string | null | undefined): string | null {
  const digits = (value ?? "").replace(/[^\d+]/g, "");
  const plain = digits.replace(/\D/g, "");
  if (plain.length < 7 || plain.length > 15) return null;
  return digits.startsWith("+") ? `+${plain}` : plain;
}

export function normalizeUrl(value: string | null | undefined): string | null {
  const raw = (value ?? "").trim();
  if (!raw) return null;
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    url.protocol = "https:";
    url.hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    url.hash = "";
    for (const key of Array.from(url.searchParams.keys())) {
      if (/^(utm_|fbclid|gclid|ref$)/i.test(key)) url.searchParams.delete(key);
    }
    const path = url.pathname.replace(/\/+$/, "");
    const query = url.searchParams.toString();
    return `${url.hostname}${path}${query ? `?${query}` : ""}`.toLowerCase();
  } catch {
    return null;
  }
}

export function domainOf(value: string | null | undefined): string | null {
  const normalized = normalizeUrl(value);
  if (!normalized) return null;
  return normalized.split("/")[0] || null;
}

export function normalizeHandle(value: string | null | undefined): string | null {
  const v = (value ?? "").trim().replace(/^@/, "").toLowerCase();
  if (!v || /\s/.test(v)) return null;
  return v;
}

export function slugifyRole(value: string): string {
  return normalizeName(value).replace(/\s+/g, "_");
}

export function splitList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof value !== "string") return [];
  return value
    .split(/[;|]/)
    .flatMap((part) => part.split(","))
    .map((v) => v.trim())
    .filter(Boolean);
}

export function dedupeStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    const key = value.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(value);
    }
  }
  return out;
}

/** Levenshtein distance, bounded for short strings. */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    for (let j = 1; j <= b.length; j++) {
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = curr;
  }
  return prev[b.length];
}

export function nameSimilarity(a: string, b: string): number {
  const left = normalizeName(a);
  const right = normalizeName(b);
  if (!left || !right) return 0;
  if (left === right) return 1;
  const distance = editDistance(left, right);
  const ratio = 1 - distance / Math.max(left.length, right.length);
  const leftTokens = new Set(left.split(" "));
  const rightTokens = new Set(right.split(" "));
  const overlap = Array.from(leftTokens).filter((t) => rightTokens.has(t)).length;
  const jaccard = overlap / new Set([...Array.from(leftTokens), ...Array.from(rightTokens)]).size;
  return Math.max(0, Math.min(1, Math.max(ratio, jaccard)));
}
