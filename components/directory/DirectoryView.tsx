import { ARTIST_DIRECTORY_LISTED } from "@/lib/artist-directory-flag";
import Link from "next/link";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { DirectoryCategoryGrid } from "@/components/marketing/DirectoryCategoryGrid";
import { DirectoryClient } from "@/components/directory/DirectoryClient";
import HumanServicesStub from "@/components/directory/HumanServicesStub";
import {
  createServerAuthClient,
  createServiceClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { getDirectoryFacets, searchDirectory } from "@/lib/directory";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";

export type DirectoryAccessTier = "public" | "paid";

export const PUBLIC_DIRECTORY_PATH = "/directory";
export const APP_DIRECTORY_PATH = "/app/marketplace/directory";

/**
 * Industry directory — shared server component.
 * Browse for everyone; contacts + CSV for every signed-in account.
 * If the database is unreachable we say so — never substitute sample listings.
 *
 * Rendered in two places: the public marketing page (/directory) and inside
 * the signed-in app shell (/app/marketplace/directory), so artists never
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
      const auth = createServerAuthClient();
      const {
        data: { user },
      } = await auth.auth.getUser();
      const sb = createServiceClient();
      const signedIn = Boolean(user);
      tier = signedIn ? "paid" : "public";

      const [page, f] = await Promise.all([
        searchDirectory(
          sb,
          {
            limit: 24,
            sort: "region",
            dir: "asc",
            ...(initialCategory ? { category: initialCategory } : {}),
          },
          { authed: signedIn },
        ),
        getDirectoryFacets(sb),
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

  const badge = tier === "paid" ? "Contacts + CSV included" : "Sign in for contacts + CSV";

  return (
    <div className={inApp ? "mx-auto max-w-7xl px-4 py-8 sm:px-6" : "mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16"}>
      {/* Directory Switcher Bar (public only — the artist roster is a public page) */}
      {!inApp && (
      <div className="mb-8 flex items-center justify-between border-b border-line pb-4">
        {ARTIST_DIRECTORY_LISTED ? (
          <div className="flex items-center rounded-ap border border-line bg-muted/60 p-1">
            <Link
              href="/directory"
              className="rounded-ap bg-card px-4 py-2 text-xs font-bold text-ink shadow-ap transition-colors"
            >
              Industry Contacts ({DIRECTORY_TOTAL_LABEL}+)
            </Link>
            <Link
              href="/artists"
              className="rounded-ap px-4 py-2 text-xs font-semibold text-ink-soft transition-colors hover:text-ink"
            >
              Independent Artist Roster & EPKs
            </Link>
          </div>
        ) : (
          <span className="text-xs font-bold text-ink">Industry Contacts ({DIRECTORY_TOTAL_LABEL}+)</span>
        )}
        <Link
          href="/app/epk"
          className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
        >
          <span>Build your EPK →</span>
        </Link>
      </div>
      )}

      <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeading
          eyebrow="Industry directory"
          title="The industry Rolodex — built to search."
          sub={`One of the largest music-industry contact graphs available to independent artists: ${DIRECTORY_TOTAL_LABEL}+ venues, studios, curators, press, radio, and blogs. Filter like a data platform. Browse free. Sign in for contacts + CSV at no extra cost.`}
          className="max-w-3xl"
        />
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col lg:items-end">
          <div className="flex flex-wrap gap-2 text-sm">
            {[`${DIRECTORY_TOTAL_LABEL}+ listings`, "Search & filters", badge].map(
              (s) => (
                <span
                  key={s}
                  className="rounded-full border border-line bg-card px-3 py-1.5 font-medium text-ink-soft shadow-sm"
                >
                  {s}
                </span>
              ),
            )}
          </div>
          <Link href={tier === "paid" ? "/app/desks" : "/signup?next=/directory"} className="inline-flex items-center justify-center rounded-ap bg-ink px-5 py-2.5 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand">
            {tier === "paid" ? "Open Workspace teams →" : "Sign up free for contacts + CSV →"}
          </Link>
        </div>
      </div>

      <DirectoryCategoryGrid className="mb-12" basePath={basePath} />

      {unavailable ? (
        <p className="mb-10 rounded-ap border border-line bg-muted/60 px-4 py-6 text-center text-sm text-ink-soft" role="status">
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

      <HumanServicesStub />
    </div>
  );
}
