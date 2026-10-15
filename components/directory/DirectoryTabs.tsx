import Link from "next/link";
import { cn } from "@/lib/utils";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { FREE_RESOURCES } from "@/lib/artist-resources";

export type DirectoryTab = "contacts" | "resources";

/**
 * Directory sub-navigation. Works for both the public pages (/directory) and
 * the in-app copy (/app/shop/directory) — pass the matching `basePath`.
 */
export function DirectoryTabs({
  basePath,
  active,
  rosterHref,
}: {
  basePath: string;
  active: DirectoryTab;
  /** Public artist roster link, only when that directory is switched on. */
  rosterHref?: string;
}) {
  const tabs: { id: DirectoryTab; label: string; href: string; count: string; free?: boolean }[] = [
    { id: "contacts", label: "Industry contacts", href: basePath, count: `${DIRECTORY_TOTAL_LABEL}+` },
    { id: "resources", label: "Free resources", href: `${basePath}/resources`, count: String(FREE_RESOURCES.length), free: true },
  ];
  return (
    <nav aria-label="Directory sections" className="flex flex-wrap items-center gap-1 border-b border-line">
      {tabs.map((t) => {
        const on = t.id === active;
        return (
          <Link
            key={t.id}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors",
              on ? "border-brand text-ink" : "border-transparent text-ink-soft hover:text-ink",
            )}
          >
            {t.label}
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
                t.free ? "bg-gold-soft text-gold-ink" : "bg-muted text-ink-soft",
              )}
            >
              {t.count}
            </span>
          </Link>
        );
      })}
      {rosterHref && (
        <Link
          href={rosterHref}
          className="-mb-px ml-auto border-b-2 border-transparent px-4 py-3 text-sm font-semibold text-ink-soft transition-colors hover:text-ink"
        >
          Artist roster &amp; EPKs
        </Link>
      )}
    </nav>
  );
}
