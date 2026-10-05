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
import { getDirectoryListings, getDirectoryCategories } from "@/lib/content";
import {
  DIRECTORY_TOTAL,
  DIRECTORY_TOTAL_LABEL,
} from "@/lib/directory-stats";

export type DirectoryAccessTier = "public" | "paid";

export const PUBLIC_DIRECTORY_PATH = "/directory";
export const APP_DIRECTORY_PATH = "/app/marketplace/directory";

/**
 * Industry directory — shared server component.
 * Browse for everyone; contacts + CSV for every signed-in account.
 * Falls back to the public sample set when Supabase is offline.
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
  let usingSample = false;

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
      usingSample = true;
    }
  } else {
    usingSample = true;
  }

  if (usingSample) {
    const sample = getDirectoryListings();
    const filtered = initialCategory
      ? sample.filter(
          (l) =>
            l.category.toLowerCase() === initialCategory.toLowerCase() ||
            l.category.toLowerCase().includes(initialCategory.toLowerCase()),
        )
      : sample;
    const source = filtered.length > 0 ? filtered : sample;
    initialResults = source.slice(0, 24).map((l, i) => ({
      id: `sample-${i}`,
      name: l.name,
      category: l.category,
      city: l.city || null,
      state: l.state || null,
      genre: l.genres ?? [],
      url: l.url || null,
      description: l.description || null,
      verified: Boolean(l.verified),
      verification_status: l.verified ? "verified" : "unverified",
    }));
    initialTotal = initialCategory ? source.length : Math.max(sample.length, DIRECTORY_TOTAL);
    facets = {
      categories: getDirectoryCategories().map((value) => ({ value, count: 0 })),
      states: [],
      genres: [],
    };
    usingSample = true;
  }

  const badge = tier === "paid" ? "Contacts + CSV included" : "Sign in for contacts + CSV";

  return (
    <div className={inApp ? "mx-auto max-w-7xl px-4 py-8 sm:px-6" : "mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16"}>
      {/* Directory Switcher Bar (public only — the artist roster is a public page) */}
      {!inApp && (
      <div className="mb-8 flex items-center justify-between border-b border-line pb-4">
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
            {tier === "paid" ? "Open Workspace desks →" : "Sign up free for contacts + CSV →"}
          </Link>
        </div>
      </div>

      <DirectoryCategoryGrid className="mb-12" basePath={basePath} />

      {usingSample ? (
        <p className="mb-6 rounded-ap border border-line bg-muted/60 px-4 py-3 text-sm text-ink-soft">
          Showing the public sample graph while the live database connects.
          The product catalogue size is {DIRECTORY_TOTAL_LABEL}+ listings.
        </p>
      ) : null}

      <DirectoryClient
        initialResults={initialResults as never}
        initialTotal={initialTotal}
        facets={facets}
        tier={tier}
        initialCategory={initialCategory}
        basePath={basePath}
      />

      <HumanServicesStub />
    </div>
  );
}
