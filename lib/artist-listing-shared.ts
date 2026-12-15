/**
 * Artist listing helpers shared by the browser, API routes and tests.
 * Pure functions only — no database, no server-only imports.
 *
 * A "listing" is one public artist page at /artists/<slug>. It is either
 * claimed (owned by a signed-in user) or unclaimed (imported by the operator,
 * waiting for the real artist to claim it).
 */

export const LINK_KEYS = ["instagram", "tiktok", "youtube", "spotify", "apple", "soundcloud"] as const;
export type LinkKey = (typeof LINK_KEYS)[number];
export type ArtistLinks = Partial<Record<LinkKey, string>>;

export const LINK_LABELS: Record<LinkKey, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  spotify: "Spotify",
  apple: "Apple Music",
  soundcloud: "SoundCloud",
};

export type ListingStatus = "unclaimed" | "claimed";

/** What the public site is allowed to see. Never includes contact_email or owner ids. */
export interface ArtistListing {
  id: string;
  slug: string;
  name: string;
  genre: string;
  city: string;
  bio: string;
  imageUrl: string;
  websiteUrl: string;
  bookingEmail: string;
  links: ArtistLinks;
  status: ListingStatus;
  isPublished: boolean;
}

/** What an artist (or the operator) can write. */
export interface ArtistListingInput {
  name: string;
  slug?: string;
  genre?: string;
  city?: string;
  bio?: string;
  imageUrl?: string;
  websiteUrl?: string;
  bookingEmail?: string;
  links?: ArtistLinks;
  isPublished?: boolean;
}

export const LIMITS = { name: 120, genre: 80, city: 80, bio: 1500, url: 500, email: 200, message: 600 } as const;

/** "Jay Rivers!" -> "jay-rivers". Always matches the DB check: ^[a-z0-9]+(-[a-z0-9]+)*$ */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

export function isValidSlug(value: string): boolean {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value) && value.length <= 60;
}

export function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

/** Bio keeps its line breaks. */
export function cleanBio(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, LIMITS.bio);
}

/**
 * Only http(s) links are ever stored (blocks javascript: and friends).
 * "instagram.com/x" becomes "https://instagram.com/x". Returns "" when unusable.
 */
export function normalizeUrl(value: unknown): string {
  const raw = cleanText(value, LIMITS.url);
  if (!raw || raw.startsWith("@")) return "";
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    if (!url.hostname.includes(".")) return "";
    return url.toString();
  } catch {
    return "";
  }
}

export function normalizeEmail(value: unknown): string {
  const email = cleanText(value, LIMITS.email).toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
}

export function normalizeLinks(input: unknown): ArtistLinks {
  const out: ArtistLinks = {};
  if (!input || typeof input !== "object") return out;
  for (const key of LINK_KEYS) {
    const url = normalizeUrl((input as Record<string, unknown>)[key]);
    if (url) out[key] = url;
  }
  return out;
}

/** Cleans an artist's own edit form. Returns the first problem as a plain-English error. */
export function cleanListingInput(
  raw: Partial<Record<keyof ArtistListingInput, unknown>>,
): { ok: true; value: Required<Omit<ArtistListingInput, "slug">> & { slug: string } } | { ok: false; error: string } {
  const name = cleanText(raw.name, LIMITS.name);
  if (!name) return { ok: false, error: "Add your artist name." };

  const slugSource = cleanText(raw.slug, 80) || name;
  const slug = slugify(slugSource);
  if (!slug) return { ok: false, error: "Your page address needs at least one letter or number." };

  for (const [field, label] of [["websiteUrl", "Website"], ["imageUrl", "Photo"]] as const) {
    if (cleanText(raw[field], LIMITS.url) && !normalizeUrl(raw[field])) {
      return { ok: false, error: `${label} link doesn't look right. Use a full link like https://example.com.` };
    }
  }
  const rawLinks = (raw.links && typeof raw.links === "object" ? raw.links : {}) as Record<string, unknown>;
  for (const key of LINK_KEYS) {
    if (cleanText(rawLinks[key], LIMITS.url) && !normalizeUrl(rawLinks[key])) {
      return { ok: false, error: `${LINK_LABELS[key]} link doesn't look right. Use a full link like https://example.com/you.` };
    }
  }
  if (cleanText(raw.bookingEmail, LIMITS.email) && !normalizeEmail(raw.bookingEmail)) {
    return { ok: false, error: "Booking email doesn't look right." };
  }

  return {
    ok: true,
    value: {
      name,
      slug,
      genre: cleanText(raw.genre, LIMITS.genre),
      city: cleanText(raw.city, LIMITS.city),
      bio: cleanBio(raw.bio),
      imageUrl: normalizeUrl(raw.imageUrl),
      websiteUrl: normalizeUrl(raw.websiteUrl),
      bookingEmail: normalizeEmail(raw.bookingEmail),
      links: normalizeLinks(rawLinks),
      isPublished: raw.isPublished === false ? false : true,
    },
  };
}

// ---------------------------------------------------------------------------
// CSV import (operator uploads the list of artists he generated)
// ---------------------------------------------------------------------------

/** RFC 4180 parser: quoted fields, escaped quotes, CRLF, and a leading BOM. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  return rows;
}

/** Column-name variants we accept, so the operator's spreadsheet doesn't have to match exactly. */
const HEADER_ALIASES: Record<string, string> = {
  name: "name", artist: "name", artistname: "name", stagename: "name",
  slug: "slug", handle: "slug", username: "slug",
  genre: "genre", genres: "genre", style: "genre",
  city: "city", location: "city", hometown: "city",
  bio: "bio", description: "bio", about: "bio",
  website: "websiteUrl", websiteurl: "websiteUrl", url: "websiteUrl", site: "websiteUrl",
  image: "imageUrl", imageurl: "imageUrl", photo: "imageUrl", avatar: "imageUrl",
  bookingemail: "bookingEmail", booking: "bookingEmail",
  email: "contactEmail", contactemail: "contactEmail",
  instagram: "instagram", ig: "instagram",
  tiktok: "tiktok",
  youtube: "youtube", yt: "youtube",
  spotify: "spotify",
  apple: "apple", applemusic: "apple",
  soundcloud: "soundcloud",
};

export interface ImportRow {
  /** 1-based spreadsheet row number (header is row 1) for error messages. */
  line: number;
  input: ArtistListingInput;
  /** Private: only used to auto-verify a claim from the same email. */
  contactEmail: string;
}

export interface ParsedImport {
  rows: ImportRow[];
  errors: string[];
}

export function parseImportCsv(text: string): ParsedImport {
  const table = parseCsv(text);
  if (table.length < 2) return { rows: [], errors: ["The file needs a header row and at least one artist."] };

  const columns = table[0].map((h) => HEADER_ALIASES[h.toLowerCase().replace(/[^a-z]/g, "")] ?? "");
  if (!columns.includes("name")) {
    return { rows: [], errors: ['No "name" column found. The first row must include a column called name (or artist).'] };
  }

  const rows: ImportRow[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();

  table.slice(1).forEach((cells, index) => {
    const line = index + 2;
    const record: Record<string, string> = {};
    columns.forEach((key, i) => {
      if (key && !record[key]) record[key] = cells[i] ?? "";
    });
    if (!cleanText(record.name, LIMITS.name)) {
      errors.push(`Row ${line}: no artist name — skipped.`);
      return;
    }
    // Bulk imports are forgiving: an unusable link is dropped (with a warning), not the whole artist.
    const dropped: string[] = [];
    const url = (key: string) => {
      const raw = cleanText(record[key], LIMITS.url);
      const good = normalizeUrl(raw);
      if (raw && !good) dropped.push(key);
      return good;
    };
    const email = cleanText(record.bookingEmail, LIMITS.email);
    if (email && !normalizeEmail(email)) dropped.push("bookingEmail");
    const cleaned = cleanListingInput({
      name: record.name,
      slug: record.slug,
      genre: record.genre,
      city: record.city,
      bio: record.bio,
      websiteUrl: url("websiteUrl"),
      imageUrl: url("imageUrl"),
      bookingEmail: normalizeEmail(email),
      links: {
        instagram: url("instagram"), tiktok: url("tiktok"), youtube: url("youtube"),
        spotify: url("spotify"), apple: url("apple"), soundcloud: url("soundcloud"),
      },
    });
    if (!cleaned.ok) {
      errors.push(`Row ${line} (${cleanText(record.name, 40)}): ${cleaned.error} — skipped.`);
      return;
    }
    if (seen.has(cleaned.value.slug)) {
      errors.push(`Row ${line} (${cleaned.value.name}): same page address as an earlier row — skipped.`);
      return;
    }
    seen.add(cleaned.value.slug);
    if (dropped.length) errors.push(`Row ${line} (${cleaned.value.name}): ignored unusable ${dropped.join(", ")} — artist still imported.`);
    rows.push({ line, input: cleaned.value, contactEmail: normalizeEmail(record.contactEmail) });
  });

  return { rows, errors };
}
