import { ArrowUpRight, CheckCircle, Star } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import {
  ACCESS_LABEL,
  resourceHost,
  resourceInitials,
  type ArtistResource,
  type ResourceAccess,
  type ResourceCategoryId,
} from "@/lib/artist-resources";

const ACCESS_STYLE: Record<ResourceAccess, string> = {
  free: "bg-success/10 text-success ring-1 ring-success/25",
  "free-tier": "bg-gold-soft text-gold-ink ring-1 ring-gold/50",
  paid: "bg-muted text-ink-soft ring-1 ring-line",
  varies: "bg-bg text-ink-faint ring-1 ring-line",
};

/** One tint per category so the grid scans like a CRM. */
const TILE: Record<ResourceCategoryId, string> = {
  distribution: "bg-sky-100 text-sky-900",
  platforms: "bg-green-100 text-green-900",
  marketing: "bg-orange-100 text-orange-900",
  licensing: "bg-violet-100 text-violet-900",
  publishing: "bg-emerald-100 text-emerald-900",
  education: "bg-amber-100 text-amber-900",
  networking: "bg-rose-100 text-rose-900",
  legal: "bg-stone-200 text-stone-800",
  funding: "bg-teal-100 text-teal-900",
  production: "bg-indigo-100 text-indigo-900",
  analytics: "bg-cyan-100 text-cyan-900",
  events: "bg-fuchsia-100 text-fuchsia-900",
  merch: "bg-lime-100 text-lime-900",
};

export function AccessBadge({ access }: { access: ResourceAccess }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider",
        ACCESS_STYLE[access],
      )}
    >
      {ACCESS_LABEL[access]}
    </span>
  );
}

export function ResourceCard({
  resource: r,
  compact = false,
  saved = false,
  onToggleSaved,
}: {
  resource: ArtistResource;
  compact?: boolean;
  saved?: boolean;
  /** When set, the card shows a save star (client lists only). */
  onToggleSaved?: () => void;
}) {
  return (
    <article className="group relative flex h-full flex-col rounded-2xl border border-line bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-ap-lg">
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl font-display text-sm font-bold", TILE[r.category])}
        >
          {resourceInitials(r.name)}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-base font-bold leading-snug text-ink">
            <a
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              className="after:absolute after:inset-0 after:content-[''] hover:text-brand"
            >
              {r.name}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </h3>
          <p className="truncate text-xs text-ink-faint">{resourceHost(r.url)}</p>
        </div>
        {onToggleSaved ? (
          <button
            type="button"
            onClick={onToggleSaved}
            aria-pressed={saved}
            aria-label={saved ? `Remove ${r.name} from saved` : `Save ${r.name}`}
            className={cn(
              "relative z-10 -mr-1 -mt-1 rounded-md p-1.5 transition-colors hover:bg-muted",
              saved ? "text-gold-ink" : "text-ink-faint hover:text-gold-ink",
            )}
          >
            <Star className="h-5 w-5" weight={saved ? "fill" : "regular"} aria-hidden />
          </button>
        ) : (
          <ArrowUpRight
            className="h-4 w-4 shrink-0 text-ink-faint transition-colors group-hover:text-brand"
            aria-hidden
          />
        )}
      </div>

      <p className={cn("mt-3 text-sm text-ink-soft", compact ? "line-clamp-2" : "flex-1")}>{r.blurb}</p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <AccessBadge access={r.access} />
      </div>
      {r.note && (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-ink-soft">
          <CheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" weight="fill" aria-hidden />
          <span>{r.note}</span>
        </p>
      )}
    </article>
  );
}
