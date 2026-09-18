// Supabase data layer for Artispreneur.com — types + table names.
//
// Canonical clients live in lib/supabase/server.ts:
//   - createServiceClient()  — service-role, server-only, bypasses RLS.
//     Callers enforce Patrick's access tiers in code (anonymous ->
//     directory_listings_public, signed-in -> directory_listings).
//   - createServerAuthClient() — anon key, Auth session via cookies.
//   - getRequestUser() — resolve the signed-in user in API routes.
//
// No secrets are ever printed or logged. No Supabase key reaches the browser.

export const TABLES = {
  ACADEMY_CERTIFICATES: "academy_certificates",
  ACADEMY_GAMIFICATION: "academy_gamification",
  ACADEMY_PROGRESS: "academy_progress",
  CATALOG_TRACKS: "catalog_tracks",
  COURSES: "courses",
  COURSE_PROGRESS: "course_progress",
  DIRECTORY_LISTINGS: "directory_listings",
  DIRECTORY_LISTINGS_PUBLIC: "directory_listings_public",
  DIRECTORY_LISTS: "directory_lists",
  PRODUCTS: "products",
  PROFILES: "profiles",
  PURCHASES: "purchases",
  SERVICE_PREVIEWS: "service_previews",
  SERVICE_RUNS: "service_runs",
  STRIPE_EVENTS: "stripe_events",
  TOKEN_BUDGETS: "token_budgets",
  VISITORS: "visitors",
} as const;

export type VerificationStatus = "valid" | "invalid" | "unchecked" | "bounced";

export interface CatalogTrack {
  id: string;
  user_id: string;
  title: string;
  isrc: string | null;
  status: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface CourseModule {
  position: number;
  title: string;
  video_url?: string;
  [key: string]: unknown;
}

export interface Course {
  slug: string;
  title: string;
  category: string;
  level: string | null;
  excerpt: string | null;
  video_url: string | null;
  duration_min: number | null;
  tags: string[];
  modules: CourseModule[];
}

export interface CourseProgress {
  id: string;
  user_id: string;
  course_slug: string;
  checked_items: string[];
  saved: boolean;
  completed_at: string | null;
  updated_at: string;
}

export interface DirectoryListing {
  id: string;
  name: string;
  category: string;
  city: string | null;
  state: string | null;
  genre: string[];
  url: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  description: string | null;
  verified: boolean;
  source: string | null;
  verification_status: VerificationStatus;
  last_verified_at: string | null;
  bounce_count: number;
  created_at: string;
}

/** Public surface — same shape minus contact_email / contact_phone. */
export type DirectoryListingPublic = Omit<
  DirectoryListing,
  "contact_email" | "contact_phone"
>;

export interface DirectoryList {
  id: string;
  user_id: string;
  name: string;
  listing_ids: string[];
  created_at: string;
}

export interface ServiceRun {
  id: string;
  user_id: string | null;
  service: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  status: string;
  created_at: string;
}

export interface Visitor {
  id: string;
  visitor_id: string;
  first_seen: string;
  last_seen: string;
  meta: Record<string, unknown>;
}
