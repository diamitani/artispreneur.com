/**
 * Artist listings data layer (server-only) — backs /artists, /artists/[slug],
 * the profile editor in /app/profile, claims, and the operator CSV import.
 *
 * Uses the service-role client like the rest of the app; access rules live
 * here, in code. Public readers only ever get ArtistListing (no private
 * contact_email, no owner id).
 */
import "server-only";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  cleanText,
  isValidSlug,
  LIMITS,
  normalizeEmail,
  slugify,
  type ArtistLinks,
  type ArtistListing,
  type ArtistListingInput,
  type ImportRow,
  type ListingStatus,
} from "@/lib/artist-listing-shared";

const PUBLIC_COLUMNS =
  "id,slug,name,genre,city,bio,image_url,website_url,booking_email,links,status,is_published";

interface ListingRow {
  id: string;
  slug: string;
  name: string;
  genre: string | null;
  city: string | null;
  bio: string | null;
  image_url: string | null;
  website_url: string | null;
  booking_email: string | null;
  links: ArtistLinks | null;
  status: ListingStatus;
  is_published: boolean;
}

function toListing(row: ListingRow): ArtistListing {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    genre: row.genre ?? "",
    city: row.city ?? "",
    bio: row.bio ?? "",
    imageUrl: row.image_url ?? "",
    websiteUrl: row.website_url ?? "",
    bookingEmail: row.booking_email ?? "",
    links: row.links && typeof row.links === "object" ? row.links : {},
    status: row.status,
    isPublished: row.is_published,
  };
}

export class ListingError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

function db() {
  if (!isSupabaseConfigured()) throw new ListingError("Artist pages aren't connected to the database yet.", 503);
  return createServiceClient();
}

// ---------------------------------------------------------------------------
// Public reads
// ---------------------------------------------------------------------------

/**
 * Published artists for the /artists directory. The public roster is imported
 * in batches and can exceed the old 500-row preview cap, so keep the default
 * comfortably above the import tool's current batch sizes. The client only
 * mounts a small page of cards at a time.
 */
export async function listPublicArtists(limit = 20_000): Promise<ArtistListing[]> {
  if (!isSupabaseConfigured()) return [];
  const client = createServiceClient();
  const artists: ArtistListing[] = [];
  const pageSize = 1000;
  while (artists.length < limit) {
    const start = artists.length;
    const { data, error } = await client
      .from("artist_listings")
      .select(PUBLIC_COLUMNS)
      .eq("is_published", true)
      .order("name", { ascending: true })
      .order("id", { ascending: true })
      .range(start, Math.min(start + pageSize, limit) - 1);
    if (error) {
      console.error("[artist-listings] list failed", error.message);
      return [];
    }
    const page = (data as ListingRow[]).map(toListing);
    artists.push(...page);
    if (page.length < Math.min(pageSize, limit - start)) break;
  }
  return artists;
}

/** One artist by slug. Unpublished pages are only returned to their owner. */
export async function getArtistBySlug(slug: string, viewerId?: string | null): Promise<ArtistListing | null> {
  if (!isSupabaseConfigured() || !isValidSlug(slug)) return null;
  const { data, error } = await createServiceClient()
    .from("artist_listings")
    .select(`${PUBLIC_COLUMNS},owner_user_id`)
    .eq("slug", slug)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as ListingRow & { owner_user_id: string | null };
  if (!row.is_published && (!viewerId || row.owner_user_id !== viewerId)) return null;
  return toListing(row);
}

/** True when this user owns the listing with this slug. */
export async function userOwnsSlug(userId: string, slug: string): Promise<boolean> {
  if (!isSupabaseConfigured() || !isValidSlug(slug)) return false;
  const { data } = await createServiceClient()
    .from("artist_listings")
    .select("id")
    .eq("slug", slug)
    .eq("owner_user_id", userId)
    .maybeSingle();
  return Boolean(data);
}

// ---------------------------------------------------------------------------
// Owner: edit my page
// ---------------------------------------------------------------------------

export async function getOwnListing(userId: string): Promise<ArtistListing | null> {
  const { data, error } = await db()
    .from("artist_listings")
    .select(PUBLIC_COLUMNS)
    .eq("owner_user_id", userId)
    .maybeSingle();
  if (error) throw new ListingError("Could not load your artist page.", 502);
  return data ? toListing(data as ListingRow) : null;
}

function columnsFromInput(input: Required<Omit<ArtistListingInput, "slug">> & { slug: string }) {
  return {
    name: input.name,
    genre: input.genre || null,
    city: input.city || null,
    bio: input.bio || null,
    image_url: input.imageUrl || null,
    website_url: input.websiteUrl || null,
    booking_email: input.bookingEmail || null,
    links: input.links,
    is_published: input.isPublished,
    updated_at: new Date().toISOString(),
  };
}

const SLUG_TAKEN = "That page address is already taken. Try adding your city or a number.";

/**
 * Create or update the signed-in user's page. Everyone has at most one, so
 * "Edit profile" always lands on the same /artists/<slug> page.
 */
export async function saveOwnListing(
  userId: string,
  input: Required<Omit<ArtistListingInput, "slug">> & { slug: string },
): Promise<ArtistListing> {
  const sb = db();
  const { data: existing, error: lookupError } = await sb
    .from("artist_listings")
    .select("id")
    .eq("owner_user_id", userId)
    .maybeSingle();
  if (lookupError) throw new ListingError("Could not save your artist page.", 502);

  if (existing) {
    const { data, error } = await sb
      .from("artist_listings")
      .update({ ...columnsFromInput(input), slug: input.slug })
      .eq("id", (existing as { id: string }).id)
      .eq("owner_user_id", userId)
      .select(PUBLIC_COLUMNS)
      .single();
    if (error) throw new ListingError(error.code === "23505" ? SLUG_TAKEN : "Could not save your artist page.", error.code === "23505" ? 409 : 502);
    return toListing(data as ListingRow);
  }

  const { data, error } = await sb
    .from("artist_listings")
    .insert({
      ...columnsFromInput(input),
      slug: input.slug,
      status: "claimed",
      owner_user_id: userId,
      source: "user",
      claimed_at: new Date().toISOString(),
    })
    .select(PUBLIC_COLUMNS)
    .single();
  if (error) throw new ListingError(error.code === "23505" ? SLUG_TAKEN : "Could not create your artist page.", error.code === "23505" ? 409 : 502);
  return toListing(data as ListingRow);
}

// ---------------------------------------------------------------------------
// Claims
// ---------------------------------------------------------------------------

export type ClaimResult =
  | { outcome: "claimed"; slug: string }
  | { outcome: "pending" };

/** Atomically hand an unclaimed listing to a user. Returns false if it was taken in the meantime. */
async function assignOwner(listingId: string, userId: string): Promise<boolean> {
  const { data, error } = await db()
    .from("artist_listings")
    .update({
      status: "claimed",
      owner_user_id: userId,
      claimed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", listingId)
    .eq("status", "unclaimed")
    .is("owner_user_id", null)
    .select("id");
  if (error) {
    if (error.code === "23505") throw new ListingError("You already manage an artist page. Edit that one from your profile.", 409);
    throw new ListingError("Could not complete the claim.", 502);
  }
  return (data?.length ?? 0) > 0;
}

/**
 * A signed-in user asks to claim an unclaimed listing.
 *  - If their account email matches the listing's private contact email, the claim
 *    is approved instantly (they've proven they control that address).
 *  - Otherwise it goes to the operator's review queue.
 */
export async function submitClaim(
  user: { id: string; email?: string },
  slug: string,
  message: string,
): Promise<ClaimResult> {
  const sb = db();
  if (!isValidSlug(slug)) throw new ListingError("Artist page not found.", 404);

  const { data: listing, error } = await sb
    .from("artist_listings")
    .select("id,slug,status,contact_email")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new ListingError("Could not look up that artist page.", 502);
  if (!listing) throw new ListingError("Artist page not found.", 404);
  const row = listing as { id: string; slug: string; status: ListingStatus; contact_email: string | null };
  if (row.status === "claimed") throw new ListingError("This page has already been claimed.", 409);

  const { data: mine } = await sb.from("artist_listings").select("id").eq("owner_user_id", user.id).maybeSingle();
  if (mine) throw new ListingError("You already manage an artist page. Edit it from your profile.", 409);

  const userEmail = normalizeEmail(user.email);
  const listingEmail = normalizeEmail(row.contact_email);
  const cleanMessage = cleanText(message, LIMITS.message);

  if (userEmail && listingEmail && userEmail === listingEmail) {
    if (!(await assignOwner(row.id, user.id))) throw new ListingError("This page has already been claimed.", 409);
    await sb.from("artist_claims").insert({
      listing_id: row.id, user_id: user.id, email: userEmail, message: cleanMessage || "Auto-verified: matching email",
      status: "approved", reviewed_at: new Date().toISOString(),
    });
    return { outcome: "claimed", slug: row.slug };
  }

  if (!cleanMessage) {
    throw new ListingError("Tell us how we can verify you're this artist (a link to your official profile works).", 422);
  }
  const { error: insertError } = await sb.from("artist_claims").insert({
    listing_id: row.id, user_id: user.id, email: userEmail || null, message: cleanMessage, status: "pending",
  });
  if (insertError) {
    if (insertError.code === "23505") throw new ListingError("You've already requested this page. We'll email you once it's reviewed.", 409);
    throw new ListingError("Could not send your claim request.", 502);
  }
  return { outcome: "pending" };
}

// ---------------------------------------------------------------------------
// Operator: review claims + import
// ---------------------------------------------------------------------------

export interface PendingClaim {
  id: string;
  listingName: string;
  listingSlug: string;
  email: string;
  message: string;
  createdAt: string;
}

export async function listPendingClaims(): Promise<PendingClaim[]> {
  const { data, error } = await db()
    .from("artist_claims")
    .select("id,email,message,created_at,artist_listings(name,slug)")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) throw new ListingError("Could not load claim requests.", 502);
  return ((data ?? []) as unknown as Array<{
    id: string; email: string | null; message: string | null; created_at: string;
    artist_listings: { name: string; slug: string } | { name: string; slug: string }[] | null;
  }>).map((claim) => {
    const listing = Array.isArray(claim.artist_listings) ? claim.artist_listings[0] : claim.artist_listings;
    return {
      id: claim.id,
      listingName: listing?.name ?? "(deleted listing)",
      listingSlug: listing?.slug ?? "",
      email: claim.email ?? "",
      message: claim.message ?? "",
      createdAt: claim.created_at,
    };
  });
}

export async function decideClaim(claimId: string, approve: boolean): Promise<void> {
  const sb = db();
  const { data: claim, error } = await sb
    .from("artist_claims")
    .select("id,listing_id,user_id,status")
    .eq("id", claimId)
    .maybeSingle();
  if (error || !claim) throw new ListingError("Claim not found.", 404);
  const row = claim as { id: string; listing_id: string; user_id: string; status: string };
  if (row.status !== "pending") throw new ListingError("That claim was already reviewed.", 409);

  const now = new Date().toISOString();
  if (!approve) {
    await sb.from("artist_claims").update({ status: "rejected", reviewed_at: now }).eq("id", row.id);
    return;
  }
  if (!(await assignOwner(row.listing_id, row.user_id))) {
    throw new ListingError("That listing was already claimed by someone else.", 409);
  }
  await sb.from("artist_claims").update({ status: "approved", reviewed_at: now }).eq("id", row.id);
  // Anyone else who asked for the same page is now out of luck.
  await sb
    .from("artist_claims")
    .update({ status: "rejected", reviewed_at: now })
    .eq("listing_id", row.listing_id)
    .eq("status", "pending");
}

export interface ImportSummary {
  created: number;
  updated: number;
  skippedClaimed: number;
}

/**
 * Add the operator's artist list. Safe to re-run: new artists are created as
 * unclaimed, existing UNCLAIMED ones are updated with whatever the row provides
 * (blank cells never erase data), and anything already claimed is never touched.
 */
export async function importListings(rows: ImportRow[]): Promise<ImportSummary> {
  const sb = db();
  const summary: ImportSummary = { created: 0, updated: 0, skippedClaimed: 0 };
  const CHUNK = 100;

  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK);
    const slugs = chunk.map((r) => r.input.slug || slugify(r.input.name));
    const { data: existing, error } = await sb
      .from("artist_listings")
      .select("slug,status,links")
      .in("slug", slugs);
    if (error) throw new ListingError("Could not check existing artists.", 502);
    const existingBySlug = new Map(
      (existing as { slug: string; status: ListingStatus; links: ArtistLinks | null }[]).map((e) => [e.slug, e]),
    );

    const toInsert: Record<string, unknown>[] = [];
    for (let index = 0; index < chunk.length; index++) {
      const row = chunk[index];
      const slug = slugs[index];
      const current = existingBySlug.get(slug);
      if (current?.status === "claimed") {
        summary.skippedClaimed++;
      } else if (current) {
        // Refresh an unclaimed page: only fields this row actually provides, so a
        // sparse re-import (fewer columns) never erases what's already there.
        const changes: Record<string, unknown> = { name: row.input.name, updated_at: new Date().toISOString() };
        const provided: [string, string | undefined][] = [
          ["genre", row.input.genre], ["city", row.input.city], ["bio", row.input.bio],
          ["image_url", row.input.imageUrl], ["website_url", row.input.websiteUrl],
          ["booking_email", row.input.bookingEmail], ["contact_email", row.contactEmail],
        ];
        for (const [column, value] of provided) if (value) changes[column] = value;
        if (row.input.links && Object.keys(row.input.links).length) changes.links = { ...(current.links ?? {}), ...row.input.links };
        const { error: updateError } = await sb.from("artist_listings").update(changes).eq("slug", slug).eq("status", "unclaimed");
        if (updateError) throw new ListingError(`Could not update ${row.input.name}.`, 502);
        summary.updated++;
      } else {
        toInsert.push({
          name: row.input.name,
          genre: row.input.genre || null,
          city: row.input.city || null,
          bio: row.input.bio || null,
          image_url: row.input.imageUrl || null,
          website_url: row.input.websiteUrl || null,
          booking_email: row.input.bookingEmail || null,
          contact_email: row.contactEmail || null,
          links: row.input.links ?? {},
          slug,
          status: "unclaimed",
          is_published: true,
          source: "import",
        });
      }
    }
    if (toInsert.length) {
      const { error: insertError } = await sb.from("artist_listings").insert(toInsert);
      if (insertError) throw new ListingError(`Could not add artists: ${insertError.message}`, 502);
      summary.created += toInsert.length;
    }
  }
  return summary;
}
