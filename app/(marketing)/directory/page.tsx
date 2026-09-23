import { SectionHeading } from "@/components/marketing/SectionHeading";
import { DirectoryClient } from "./DirectoryClient";
import {
  createServerAuthClient,
  createServiceClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { getDirectoryFacets, searchDirectory } from "@/lib/directory";

export const metadata = {
  title: "Industry Directory",
  description:
    "The industry Rolodex: venues, studios, curators, press. Search like a data platform, save who matters, reach out directly.",
};

/**
 * Directory page — server component. Signed-in users get the authed tier
 * (contacts visible); everyone else gets the public view. The first page of
 * results + facet values render server-side; the client takes over for
 * search/filter/sort/pagination via /api/directory.
 */
export default async function DirectoryPage() {
  let tier: "public" | "authed" = "public";
  let initialResults: unknown[] = [];
  let initialTotal = 0;
  let facets = { categories: [], states: [], genres: [] } as {
    categories: { value: string; count: number }[];
    states: { value: string; count: number }[];
    genres: { value: string; count: number }[];
  };
  let unavailable = false;

  if (isSupabaseConfigured()) {
    try {
      const auth = createServerAuthClient();
      const {
        data: { user },
      } = await auth.auth.getUser();
      const authed = user !== null;
      tier = authed ? "authed" : "public";

      const sb = createServiceClient();
      const [page, f] = await Promise.all([
        searchDirectory(sb, { limit: 24, sort: "region", dir: "asc" }, { authed }),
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading
        eyebrow="Directory"
        title="The industry Rolodex."
        sub="Search thousands of venues, studios, curators, blogs, radio stations, and press. Save who matters, work your list, reach out directly."
        className="mb-10"
      />
      {unavailable ? (
        <div className="rounded-ap border border-line bg-card p-8 text-center shadow-ap">
          <p className="font-display text-xl">The directory is being connected.</p>
          <p className="mt-2 text-sm text-ink-soft">
            We&apos;re wiring up the live database — check back shortly.
          </p>
        </div>
      ) : (
        <DirectoryClient
          initialResults={initialResults as never}
          initialTotal={initialTotal}
          facets={facets}
          tier={tier}
        />
      )}
    </div>
  );
}
