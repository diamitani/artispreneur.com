/**
 * Sections (folders) for Contracts and Files: the pieces that are safe to use
 * in the browser and in tests (no server imports). The database side lives in
 * lib/folders/store.ts.
 */

export type FolderArea = "contracts" | "files";
export const FOLDER_AREAS: FolderArea[] = ["contracts", "files"];

export function isFolderArea(v: unknown): v is FolderArea {
  return v === "contracts" || v === "files";
}

export const FOLDER_NAME_MAX = 60;

/** Section colors. Same keys as the check constraint in migration 053. */
export const FOLDER_COLORS = {
  slate: "#3e5a78",
  red: "#c0272d",
  gold: "#7a5c00",
  green: "#2f6b4f",
  plum: "#7a3b6e",
  navy: "#2e4057",
  bronze: "#8a5a2b",
  teal: "#2f6f6b",
} as const;
export type FolderColor = keyof typeof FOLDER_COLORS;
export const FOLDER_COLOR_KEYS = Object.keys(FOLDER_COLORS) as FolderColor[];

export function isFolderColor(v: unknown): v is FolderColor {
  return typeof v === "string" && Object.prototype.hasOwnProperty.call(FOLDER_COLORS, v);
}

export function folderColorHex(color: string | null | undefined): string {
  return isFolderColor(color) ? FOLDER_COLORS[color] : FOLDER_COLORS.slate;
}

/**
 * One-click suggestions shown when an artist has no sections yet. These are
 * ideas, not records: nothing is created until the artist clicks one.
 */
export const SUGGESTED_FOLDERS: Record<FolderArea, { name: string; color: FolderColor }[]> = {
  contracts: [
    { name: "Business", color: "navy" },
    { name: "Music", color: "red" },
    { name: "Touring & booking", color: "teal" },
    { name: "Publishing", color: "plum" },
    { name: "Brand & merch", color: "gold" },
  ],
  files: [
    { name: "Business", color: "navy" },
    { name: "Music", color: "red" },
    { name: "Press & photos", color: "bronze" },
    { name: "Artwork", color: "plum" },
    { name: "Legal & tax", color: "green" },
  ],
};

/** Trim, collapse inner whitespace, cap the length. Returns "" when nothing usable is left. */
export function normalizeFolderName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  // Control characters (tabs, newlines, zero-width) have no place in a name.
  // eslint-disable-next-line no-control-regex
  return raw.replace(/[\u0000-\u001f\u007f​-‍﻿]/g, " ").replace(/\s+/g, " ").trim().slice(0, FOLDER_NAME_MAX);
}

export interface FolderSummary {
  id: string;
  name: string;
  color: FolderColor;
  /** How many items sit in this section. */
  count: number;
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Which section a page is looking at: a real section id, "unfiled", or everything. */
export type FolderFilter = { kind: "all" } | { kind: "unfiled" } | { kind: "folder"; id: string };

export function parseFolderFilter(raw: string | null | undefined): FolderFilter {
  if (!raw) return { kind: "all" };
  if (raw === "unfiled") return { kind: "unfiled" };
  if (UUID_RE.test(raw)) return { kind: "folder", id: raw.toLowerCase() };
  return { kind: "all" };
}

export function matchesFolder(itemFolderId: string | null | undefined, filter: FolderFilter): boolean {
  if (filter.kind === "all") return true;
  if (filter.kind === "unfiled") return !itemFolderId;
  return itemFolderId === filter.id;
}

/** Count items per section id. Items in a section that no longer exists count as unfiled. */
export function countByFolder(
  items: { folderId?: string | null }[],
  folderIds: string[],
): { byFolder: Record<string, number>; unfiled: number } {
  const known = new Set(folderIds);
  const byFolder: Record<string, number> = {};
  let unfiled = 0;
  for (const item of items) {
    if (item.folderId && known.has(item.folderId)) byFolder[item.folderId] = (byFolder[item.folderId] ?? 0) + 1;
    else unfiled += 1;
  }
  return { byFolder, unfiled };
}
