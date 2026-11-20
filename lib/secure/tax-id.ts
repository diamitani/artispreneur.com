/**
 * Tax identifier validation (US SSN / ITIN / EIN). Pure functions: no I/O,
 * no logging. Only the secure-form route calls these with a real value; the
 * agent, prompts and logs never see one.
 */

export type TaxIdKind = "ssn" | "itin" | "ein";

export interface TaxIdCheck {
  ok: boolean;
  /** Digits only (9). Present only when ok. */
  digits?: string;
  last4?: string;
  error?: string;
}

const EIN_INVALID_PREFIX = new Set(["00", "07", "08", "09", "17", "18", "19", "28", "29", "49", "69", "70", "78", "79", "89", "96", "97"]);

export function validateTaxId(kind: TaxIdKind, raw: unknown): TaxIdCheck {
  if (typeof raw !== "string") return { ok: false, error: "Enter the number." };
  const digits = raw.replace(/[\s-]/g, "");
  if (!/^\d{9}$/.test(digits)) return { ok: false, error: "It should be 9 digits." };
  const area = digits.slice(0, 3);
  const group = digits.slice(3, 5);
  const serial = digits.slice(5);
  if (kind === "ssn") {
    if (area === "000" || area === "666" || area.startsWith("9") || group === "00" || serial === "0000") {
      return { ok: false, error: "That isn't a valid Social Security number." };
    }
  } else if (kind === "itin") {
    const g = Number(group);
    const validGroup = (g >= 50 && g <= 65) || (g >= 70 && g <= 88) || (g >= 90 && g <= 92) || (g >= 94 && g <= 99);
    if (!area.startsWith("9") || !validGroup) return { ok: false, error: "That isn't a valid ITIN." };
  } else if (kind === "ein") {
    if (EIN_INVALID_PREFIX.has(digits.slice(0, 2))) return { ok: false, error: "That isn't a valid EIN." };
  } else {
    return { ok: false, error: "Unknown ID type." };
  }
  return { ok: true, digits, last4: serial };
}

export function maskTaxId(kind: TaxIdKind, last4: string): string {
  return kind === "ein" ? `••-•••${last4}` : `•••-••-${last4}`;
}
