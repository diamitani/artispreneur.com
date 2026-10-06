import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  DIRECTORY_CATEGORY_CARDS,
  DIRECTORY_TOTAL_LABEL,
  formatDirectoryCount,
  type DirectoryCategoryCard,
} from "@/lib/directory-stats";

type DirectoryCategoryGridProps = {
  /** Show the total banner above the grid. Default true. */
  showTotalBanner?: boolean;
  className?: string;
  cards?: DirectoryCategoryCard[];
  /** Directory route the cards link into. Default /directory (public). */
  basePath?: string;
};

/**
 * Premium 3×3 category card grid for marketing directory surfaces.
 * Responsive: 1 col mobile → 2 tablet → 3 desktop.
 */
export function DirectoryCategoryGrid({
  showTotalBanner = true,
  className,
  cards = DIRECTORY_CATEGORY_CARDS,
  basePath = "/directory",
}: DirectoryCategoryGridProps) {
  return (
    <div className={cn("w-full", className)}>
      {showTotalBanner ? (
        <p className="mb-6 text-center text-sm font-medium text-ink-soft sm:text-base">
          <span className="font-display text-2xl font-bold text-ink sm:text-3xl">
            {DIRECTORY_TOTAL_LABEL}
          </span>{" "}
          <span className="text-ink-soft">industry listings</span>
        </p>
      ) : null}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <li key={card.label}>
            <Link
              href={card.href.replace(/^\/directory/, basePath)}
              className="group flex h-full flex-col rounded-ap border border-line bg-card p-6 shadow-ap transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg"
            >
              <span
                className={cn(
                  "font-display text-3xl font-bold tracking-tight sm:text-4xl",
                  card.accent ?? "text-ink",
                )}
              >
                {formatDirectoryCount(card.count)}
              </span>
              <span className="mt-2 text-lg font-semibold text-ink group-hover:text-brand">
                {card.label}
              </span>
              <span className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                {card.blurb}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
