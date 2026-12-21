import { unstable_cache } from "next/cache";
import { cookies } from "next/headers";
import { ARTIST_DIRECTORY_LISTED } from "@/lib/artist-directory-flag";
import Link from "next/link";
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
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";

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
    <div className={inApp ? "mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6" : "mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6"}>
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-[22px] bg-black px-6 py-6 text-[#F5F1E8] sm:px-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FFCF00]">Industry directory</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {DIRECTORY_TOTAL_LABEL}+ industry listings. One directory.
          </h1>
          <p className="mt-1 text-sm text-[#DAD2BE]">
            Venues, radio, playlists, press, blogs and more. {signedIn ? "Contacts and CSV included." : "Sign up free for contacts and CSV."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!inApp && ARTIST_DIRECTORY_LISTED ? (
            <Link href="/artists" className="rounded-full border border-[#37322A] px-4 py-2 text-sm font-semibold text-[#F5F1E8] hover:border-[#EAB300]">Artist directory</Link>
          ) : null}
          <Link
            href={signedIn ? "/app/desks" : "/signup?next=/directory"}
            className="rounded-full bg-[#EAB300] px-4 py-2 text-sm font-bold text-black hover:bg-[#FFCF00]"
          >
            {signedIn ? "Open workspace teams" : "Sign up free for contacts + CSV"}
          </Link>
        </div>
      </header>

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

      <p className="text-xs text-ink-soft" role="note">
        Imported leads, not verified recommendations. Check the organization on its own website before outreach.
      </p>

      {!inApp && <FreeResourcesStrip basePath={basePath} />}

      <HumanServicesStub />
    </div>
  );
}
