/**
 * Redaction for logs, audit details, error messages and anything that could
 * reach a model. Two layers:
 *  1. exact known secrets for this run (every formatting variant), and
 *  2. pattern sweeps: SSN/ITIN/EIN-shaped numbers and Luhn-valid card numbers.
 */

const REDACTED = "[REDACTED]";

function luhnOk(digits: string): boolean {
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

function variants(secret: string): string[] {
  const digits = secret.replace(/\D/g, "");
  const out = new Set<string>([secret]);
  if (digits.length === 9) {
    out.add(digits);
    out.add(`${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`);
    out.add(`${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5)}`);
    out.add(`${digits.slice(0, 2)}-${digits.slice(2)}`);
  } else if (digits.length >= 4) {
    out.add(digits);
  }
  return Array.from(out).filter((v) => v.length >= 4).sort((a, b) => b.length - a.length);
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function redactText(text: string, secrets: readonly string[] = []): string {
  let out = text;
  for (const s of secrets) for (const v of variants(s)) out = out.replace(new RegExp(escapeRe(v), "g"), REDACTED);
  // SSN / ITIN / EIN shapes.
  out = out.replace(/\b\d{3}[- ]\d{2}[- ]\d{4}\b/g, REDACTED).replace(/\b\d{2}-\d{7}\b/g, REDACTED);
  // Bare 9-digit runs (tax IDs typed without dashes).
  out = out.replace(/(?<!\d)\d{9}(?!\d)/g, REDACTED);
  // Card numbers: 13–19 digits with optional spaces/dashes, Luhn-valid.
  out = out.replace(/\b(?:\d[ -]?){12,18}\d\b/g, (m) => (luhnOk(m.replace(/\D/g, "")) ? REDACTED : m));
  return out;
}

export function redactValue<T>(value: T, secrets: readonly string[] = []): T {
  if (typeof value === "string") return redactText(value, secrets) as unknown as T;
  if (Array.isArray(value)) return value.map((v) => redactValue(v, secrets)) as unknown as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = /ssn|tin|tax_?id|card_?number|pan|cvc|cvv/i.test(k) && typeof v === "string" ? REDACTED : redactValue(v, secrets);
    }
    return out as T;
  }
  return value;
}

/** True when a string looks like it contains a tax ID or card number (used to refuse secrets in chat/MCP inputs). */
export function looksSensitive(text: string): boolean {
  return redactText(text) !== text;
}
