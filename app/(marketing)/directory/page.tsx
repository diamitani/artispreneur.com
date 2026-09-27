import Link from "next/link";
import { CheckoutButton } from "@/components/billing/CheckoutButton";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { DirectoryCategoryGrid } from "@/components/marketing/DirectoryCategoryGrid";
import { DirectoryClient } from "./DirectoryClient";
import HumanServicesStub from "@/components/directory/HumanServicesStub";
import {
  createServerAuthClient,
  createServiceClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { getDirectoryFacets, searchDirectory } from "@/lib/directory";
import { getDirectoryListings, getDirectoryCategories } from "@/lib/content";
import { hasDirectoryUnlock } from "@/lib/entitlements";
import {
  DIRECTORY_TOTAL,
  DIRECTORY_TOTAL_LABEL,
} from "@/lib/directory-stats";
import {
  DIRECTORY_DOWNLOAD_SLUG,
  DIRECTORY_DOWNLOAD_PRICE_CENTS,
  formatPriceCents,
} from "@/lib/products";

export const metadata = {
  title: `Industry Directory — ${DIRECTORY_TOTAL_LABEL}+ venues & contacts`,
  description: `One of the largest music-industry directories an independent artist can search: ${DIRECTORY_TOTAL_LABEL}+ venues, studios, curators, press, radio, and blogs. Browse free; unlock contacts and CSV with All-Access or a $19.99 one-time download.`,
};

export type DirectoryAccessTier = "public" | "free" | "paid";

type PageProps = {
  searchParams?: { category?: string };
};

/**
 * Directory page — server component.
 * WL-7: browse is live for everyone; contacts + CSV require All-Access/Label.
 * Falls back to the public sample set when Supabase is offline.
 */
export default async function DirectoryPage({ searchParams }: PageProps) {
  const initialCategory =
    typeof searchParams?.category === "string" && searchParams.category.trim()
      ? searchParams.category.trim()
      : undefined;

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
      const paid = user ? await hasDirectoryUnlock(sb, user.id) : false;
      tier = paid ? "paid" : user ? "free" : "public";

      const [page, f] = await Promise.all([
        searchDirectory(
          sb,
          {
            limit: 24,
            sort: "region",
            dir: "asc",
            ...(initialCategory ? { category: initialCategory } : {}),
          },
          { authed: paid },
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

  if (usingSample || initialResults.length === 0) {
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

  const badge =
    tier === "paid"
      ? "Contacts unlocked"
      : tier === "free"
        ? "Upgrade for contacts"
        : "Browse free · unlock contacts";

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Directory Switcher Bar */}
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
          href="/epk/profile"
          target="_blank"
          className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
        >
          <span>Preview Artist EPK Profile →</span>
        </Link>
      </div>

      <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeading
          eyebrow="Industry directory"
          title="The industry Rolodex — built to search."
          sub={`One of the largest music-industry contact graphs available to independent artists: ${DIRECTORY_TOTAL_LABEL}+ venues, studios, curators, press, radio, and blogs. Filter like a data platform. Browse free. Unlock contacts + CSV with All-Access or a $19.99 one-time download.`}
          className="max-w-3xl"
        />
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col lg:items-end">
          <div className="flex flex-wrap gap-2 text-sm">
            {[`${DIRECTORY_TOTAL_LABEL}+ listings`, "Premium search & filters", badge].map(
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
          {tier === "paid" ? (
            <Link
              href="/app/desks"
              className="inline-flex items-center justify-center rounded-ap bg-ink px-5 py-2.5 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand"
            >
              Open Workspace desks →
            </Link>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row lg:flex-col lg:items-end">
              <CheckoutButton
                slug={DIRECTORY_DOWNLOAD_SLUG}
                label={`Directory download — ${formatPriceCents(DIRECTORY_DOWNLOAD_PRICE_CENTS)} once`}
                className="inline-flex items-center justify-center rounded-ap bg-ink px-5 py-2.5 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand"
              />
              {tier === "free" ? (
                <Link
                  href="/pricing"
                  className="inline-flex items-center justify-center rounded-ap border border-brand px-5 py-2.5 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
                >
                  Or All-Access $9.99/mo →
                </Link>
              ) : (
                <Link
                  href="/signup?next=/directory"
                  className="inline-flex items-center justify-center rounded-ap border border-brand px-5 py-2.5 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
                >
                  Sign up · then unlock →
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      <DirectoryCategoryGrid className="mb-12" />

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
      />

      <HumanServicesStub />
    </div>
  );
}
