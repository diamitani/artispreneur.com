import { unstable_cache } from "next/cache";
import { cookies } from "next/headers";
import { ARTIST_DIRECTORY_LISTED } from "@/lib/artist-directory-flag";
import Link from "next/link";
import { DirectoryHero } from "@/components/directory/DirectoryHero";
import { DirectoryTabs } from "@/components/directory/DirectoryTabs";
import { FreeResourcesStrip } from "@/components/directory/FreeResourcesStrip";
import { DirectoryClient } from "@/components/directory/DirectoryClient";
import HumanServicesStub from "@/components/directory/HumanServicesStub";
import {
  createServerAuthClient,
  createServiceClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import {
  getCachedDirectoryFacets,
  getCachedPublicDirectoryPage,
  searchDirectory,
} from "@/lib/directory";
import { DIRECTORY_CATEGORY_CARDS, DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { FREE_RESOURCES } from "@/lib/artist-resources";

export type DirectoryAccessTier = "public" | "paid";

export const PUBLIC_DIRECTORY_PATH = "/directory";
export const APP_DIRECTORY_PATH = "/app/shop/directory";

const loadCachedFacets = unstable_cache(
  async () => getCachedDirectoryFacets(createServiceClient()),
  ["directory-facets-v1"],
  { revalidate: 3600, tags: ["directory-facets"] },
);

const loadCachedPublicPage = unstable_cache(
  async (category: string) =>
    getCachedPublicDirectoryPage(category || undefined, createServiceClient()),
  ["directory-public-initial-v1"],
  { revalidate: 300, tags: ["directory-public"] },
);

/**
 * Industry directory — shared server component.
 * Browse for everyone; contacts + CSV for every signed-in account.
 * If the database is unreachable we say so — never substitute sample listings.
 *
 * Rendered in two places: the public marketing page (/directory) and inside
 * the signed-in app shell (/app/shop/directory), so artists never
 * leave the sidebar. `inApp` swaps links to stay inside the app.
 */
export async function DirectoryView({ category, inApp = false }: { category?: string; inApp?: boolean }) {
  const basePath = inApp ? APP_DIRECTORY_PATH : PUBLIC_DIRECTORY_PATH;
  const initialCategory = typeof category === "string" && category.trim() ? category.trim() : undefined;

  let tier: DirectoryAccessTier = "public";
  let initialResults: unknown[] = [];
  let initialTotal = 0;
  let facets = {
    categories: [] as { value: string; count: number }[],
    states: [] as { value: string; count: number }[],
    genres: [] as { value: string; count: number }[],
  };
  let unavailable = false;

  if (isSupabaseConfigured()) {
    try {
      const hasAuthCookie = cookies().getAll().some((c) => c.name.startsWith("sb-"));
      let signedIn = false;
      if (hasAuthCookie) {
        const auth = createServerAuthClient();
        const {
          data: { user },
        } = await auth.auth.getUser();
        signedIn = Boolean(user);
      }
      tier = signedIn ? "paid" : "public";

      const [page, f] = await Promise.all([
        signedIn
          ? searchDirectory(
              createServiceClient(),
              {
                limit: 24,
                sort: "region",
                dir: "asc",
                ...(initialCategory ? { category: initialCategory } : {}),
              },
              { authed: true },
            )
          : loadCachedPublicPage(initialCategory ?? ""),
        loadCachedFacets(),
      ]);
      initialResults = page.results;
      initialTotal = page.total;
      facets = f;
    } catch {
      unavailable = true;
    }
  } else {
    unavailable = true;
  }

  const signedIn = tier === "paid";

  return (
    <div className={inApp ? "mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6" : "mx-auto max-w-7xl space-y-5 px-4 py-10 sm:px-6 sm:py-14"}>
      <DirectoryHero
        compact={inApp}
        eyebrow="Industry directory"
        title={inApp ? "Directory" : "Every door you could knock on — in one searchable list."}
        sub={`${DIRECTORY_TOTAL_LABEL}+ venues, studios, curators, press, radio and blogs. Filter like a CRM, save the ones that fit, and ${
          signedIn ? "export contacts as CSV." : "sign up free for contacts + CSV at no extra cost."
        }`}
        stats={[
          { label: "Industry listings", value: `${DIRECTORY_TOTAL_LABEL}+` },
          { label: "Featured categories", value: String(DIRECTORY_CATEGORY_CARDS.length) },
          { label: "Free resources", value: String(FREE_RESOURCES.length), hint: "Free or free to start" },
          { label: "Your access", value: signedIn ? "Full" : "Browse", hint: signedIn ? "Contacts + CSV included" : "Sign up free for contacts + CSV" },
        ]}
        action={
          <Link
            href={signedIn ? "/app/desks" : "/signup?next=/directory"}
            className={inApp ? "inline-flex items-center rounded-ap border border-line bg-white px-3 py-2 text-xs font-semibold text-ink transition hover:bg-muted" : "inline-flex items-center rounded-lg bg-gold px-4 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-white"}
          >
            {signedIn ? (inApp ? "Open workspace teams" : "Open Workspace teams →") : "Sign up free for contacts + CSV →"}
          </Link>
        }
      />

      <p className={inApp ? "rounded-ap border border-line bg-muted px-3 py-2 text-xs text-ink-soft" : "rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-ink-soft"} role="note">
        Imported leads, not verified recommendations. Some names, locations and website links may not match. Check the organization on its own website before outreach or export use.
      </p>

      {!inApp && (
        <DirectoryTabs
          basePath={basePath}
          active="contacts"
          rosterHref={ARTIST_DIRECTORY_LISTED ? "/artists" : undefined}
        />
      )}

      {unavailable ? (
        <p className="rounded-2xl border border-line bg-card px-4 py-6 text-center text-sm text-ink-soft" role="status">
          The directory is temporarily unavailable. Please try again in a few minutes.
        </p>
      ) : (
        <DirectoryClient
          initialResults={initialResults as never}
          initialTotal={initialTotal}
          facets={facets}
          tier={tier}
          initialCategory={initialCategory}
          basePath={basePath}
        />
      )}

      {!inApp && <FreeResourcesStrip basePath={basePath} />}

      <HumanServicesStub />
    </div>
  );
}
