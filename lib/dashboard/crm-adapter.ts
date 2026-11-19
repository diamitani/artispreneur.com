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

import type { DirectoryFacets, DirectoryListing } from "@/lib/directory";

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
