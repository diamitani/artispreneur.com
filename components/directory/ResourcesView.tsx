import Link from "next/link";
import { ARTIST_DIRECTORY_LISTED } from "@/lib/artist-directory-flag";
import {
  ARTIST_RESOURCES,
  FREE_RESOURCES,
  RESOURCES_VERIFIED_ON,
  RESOURCE_CATEGORIES,
} from "@/lib/artist-resources";
import { DirectoryHero } from "./DirectoryHero";
import { DirectoryTabs } from "./DirectoryTabs";
import { ResourcesClient } from "./ResourcesClient";

/** Free artist resources tab — shared by /directory/resources and /app/shop/directory/resources. */
export function ResourcesView({ basePath, inApp = false }: { basePath: string; inApp?: boolean }) {
  const fullyFree = ARTIST_RESOURCES.filter((r) => r.access === "free").length;
  return (
    <div className={inApp ? "mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6" : "mx-auto max-w-7xl space-y-5 px-4 py-10 sm:px-6 sm:py-14"}>
      <DirectoryHero
        compact={inApp}
        eyebrow="Free artist resources"
        title={inApp ? "Free resources" : "Tools you can use today — without paying first."}
        sub="Royalty collection, recording software, funding, networking and more. We checked every link on the company's own site, and we say plainly what is free and what isn't."
        stats={[
          { label: "Free or free to start", value: String(FREE_RESOURCES.length) },
          { label: "Fully free", value: String(fullyFree), hint: "No paid tier needed" },
          { label: "Categories", value: String(RESOURCE_CATEGORIES.length) },
          { label: "Links verified", value: String(ARTIST_RESOURCES.length), hint: RESOURCES_VERIFIED_ON },
        ]}
        action={
          <Link
            href={basePath}
            className={inApp ? "inline-flex items-center rounded-ap border border-line bg-white px-3 py-2 text-xs font-semibold text-ink transition hover:bg-muted" : "inline-flex items-center rounded-lg bg-gold px-4 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-white"}
          >
            {inApp ? "Browse industry contacts" : "Browse industry contacts →"}
          </Link>
        }
      />
      {!inApp && (
        <DirectoryTabs
          basePath={basePath}
          active="resources"
          rosterHref={ARTIST_DIRECTORY_LISTED ? "/artists" : undefined}
        />
      )}
      <ResourcesClient />
      <p className="px-1 text-xs leading-relaxed text-ink-faint">
        Last checked {RESOURCES_VERIFIED_ON}. “Free to start” means there is a free plan, trial-free tier or no upfront cost, with
        paid upgrades or fees on earnings. Pricing changes — confirm current terms on the company&apos;s site before you sign
        up. Links go straight to each company; Artispreneur does not earn a commission on them.
      </p>
    </div>
  );
}
