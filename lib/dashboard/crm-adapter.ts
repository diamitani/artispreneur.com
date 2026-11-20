/**
 * CRM adapter — the CRM surface reads the REAL directory API.
 *
 * There is no dedicated CRM table or API in this codebase (verified
 * 2026-11-18: no /api/crm route, no contacts table). The directory is the
 * industry Rolodex (41,810 listings) and its existing routes already serve
 * exactly what a CRM list/record view needs, with Patrick's access tiers
 * enforced server-side:
 *   - GET /api/directory?q&category&state&genre&verified&verification_status&sort&dir&limit&offset
 *     -> { tier_applied, total, limit, offset, results: DirectoryListing[] }
 *   - GET /api/directory/[id] -> { tier_applied, listing: DirectoryListing }
 *   - GET /api/directory/facets -> { categories, states, genres }
 *
 * This module is a thin typed wrapper over those shapes. It adds NO new
 * data source and changes NO API behavior.
 *
 * TODO (CRM backend — not built, never fake it):
 *   - Pipeline stage, owner, last-touch date, notes, and activity/timeline
 *     entries have NO backend table. The record view renders them as
 *     clearly-marked placeholders. Do not invent stage values from
 *     directory fields (verified/category are NOT pipeline stages).
 *   - When a contacts/CRM table ships, extend CrmContact here and point
 *     these functions at the new route; the list/record components should
 *     not need structural changes.
 */

import {
  canonicalCategory,
  type DirectoryFacets,
  type DirectoryListing,
} from "@/lib/directory";

/** A CRM contact IS a directory listing. Same shape, CRM naming. */
export type CrmContact = DirectoryListing;

export interface CrmQuery {
  q?: string;
  category?: string;
  state?: string;
  genre?: string;
  verifiedOnly?: boolean;
  verificationStatus?: "valid" | "invalid" | "unchecked" | "bounced";
  sort?: "name" | "category" | "city" | "created_at" | "region";
  dir?: "asc" | "desc";
  limit?: number;
  offset?: number;
}

export interface CrmPage {
  tier: "public" | "authed";
  total: number;
  limit: number;
  offset: number;
  results: CrmContact[];
}

export interface CrmRecord {
  tier: "public" | "authed";
  listing: CrmContact;
}

async function readError(res: Response, fallback: string): Promise<string> {
  try {
    const body = await res.json();
    return typeof body?.error === "string" ? body.error : fallback;
  } catch {
    return fallback;
  }
}

/** List contacts. Mirrors the DirectoryClient query contract exactly. */
export async function fetchCrmContacts(query: CrmQuery): Promise<CrmPage> {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category) params.set("category", query.category);
  if (query.state) params.set("state", query.state);
  if (query.genre) params.set("genre", query.genre);
  if (query.verifiedOnly) params.set("verified", "true");
  if (query.verificationStatus)
    params.set("verification_status", query.verificationStatus);
  if (query.sort) params.set("sort", query.sort);
  if (query.dir) params.set("dir", query.dir);
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  if (query.offset !== undefined) params.set("offset", String(query.offset));

  const res = await fetch(`/api/directory?${params.toString()}`);
  if (!res.ok) throw new Error(await readError(res, "CRM request failed"));
  const body = await res.json();
  return {
    tier: body.tier_applied === "authed" ? "authed" : "public",
    total: body.total ?? 0,
    limit: body.limit ?? 0,
    offset: body.offset ?? 0,
    results: (body.results ?? []) as CrmContact[],
  };
}

/** Thrown when the directory API returns 404 for a single contact. Lets
 * the record view render a distinct not-found state (no futile Retry)
 * instead of branching on an error-message string. */
export class CrmContactNotFoundError extends Error {
  readonly status = 404;
  constructor() {
    super("Contact not found.");
    this.name = "CrmContactNotFoundError";
  }
}

/** Single contact record. Contacts are visible only on the authed tier. */
export async function fetchCrmContact(id: string): Promise<CrmRecord> {
  const res = await fetch(`/api/directory/${encodeURIComponent(id)}`);
  if (!res.ok) {
    if (res.status === 404) throw new CrmContactNotFoundError();
    throw new Error(await readError(res, "Couldn't load this contact."));
  }
  const body = await res.json();
  return {
    tier: body.tier_applied === "authed" ? "authed" : "public",
    listing: body.listing as CrmContact,
  };
}

/** Filter values + counts for the CRM filter bar. */
export async function fetchCrmFacets(): Promise<DirectoryFacets> {
  const res = await fetch("/api/directory/facets");
  if (!res.ok) throw new Error(await readError(res, "Couldn't load filters."));
  return (await res.json()) as DirectoryFacets;
}

/**
 * Multi-directory membership — Phase 2.
 *
 * A contact sits in several directories at once, and every membership
 * below is derived from fields the directory API already returns — no
 * membership is invented, and no membership table exists yet:
 *   - Role directory: the listing's single category (canonical label;
 *     the href carries the RAW db value because /api/directory expands
 *     canonical labels to every raw spelling — see categoryDbValues).
 *   - Sound directories: one per genre in the listing's genre array
 *     (a listing can carry several sounds, so it belongs to several
 *     sound directories).
 *   - Region directory: the listing's state, when it has one.
 * Each membership links to the CRM list filtered to that directory, so
 * membership is filterable, not just displayed.
 *
 * TODO (CRM backend — not built): user-created directories / saved
 * lists (e.g. a personal "Pitch list" or "Booking pipeline") need a
 * contacts + list-membership table and /api/crm routes. Until then,
 * memberships are exactly the derived ones above; do not present any
 * other list as if the contact belonged to it.
 */
export type DirectoryKind = "role" | "sound" | "region";

export interface DirectoryMembership {
  kind: DirectoryKind;
  label: string;
  href: string;
}

export const DIRECTORY_KIND_LABELS: Record<DirectoryKind, string> = {
  role: "Role",
  sound: "Sound",
  region: "Region",
};

export function directoryMemberships(contact: CrmContact): DirectoryMembership[] {
  const out: DirectoryMembership[] = [];
  const role = canonicalCategory(contact.category);
  if (role) {
    out.push({
      kind: "role",
      label: role,
      href: `/app/crm?category=${encodeURIComponent(contact.category ?? "")}`,
    });
  }
  for (const sound of contact.genre ?? []) {
    if (!sound) continue;
    out.push({
      kind: "sound",
      label: sound,
      href: `/app/crm?genre=${encodeURIComponent(sound)}`,
    });
  }
  if (contact.state) {
    out.push({
      kind: "region",
      label: contact.state,
      href: `/app/crm?state=${encodeURIComponent(contact.state)}`,
    });
  }
  return out;
}
