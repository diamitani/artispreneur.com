/**
 * CSV generation for the directory export (paid feature).
 * RFC 4180 quoting: wrap in double quotes when the value contains a
 * comma, quote, or newline; escape quotes by doubling them.
 */

export function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return "";
  const s = Array.isArray(value) ? value.join("; ") : String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function rowsToCsv<T extends Record<string, unknown>>(
  rows: T[],
  columns: (keyof T & string)[],
): string {
  const lines = [columns.map(csvEscape).join(",")];
  for (const row of rows) {
    lines.push(columns.map((c) => csvEscape(row[c])).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}

export const DIRECTORY_CSV_COLUMNS = [
  "name",
  "category",
  "city",
  "state",
  "genre",
  "url",
  "contact_email",
  "contact_phone",
  "description",
  "verified",
  "verification_status",
  "last_verified_at",
] as const;
