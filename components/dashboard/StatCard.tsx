import { cn } from "@/lib/utils";
import type { Icon } from "@phosphor-icons/react";

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  delta?: string;
  deltaType?: "positive" | "negative" | "neutral" | "warning";
  icon?: Icon;
  className?: string;
}

export default function StatCard({
  label,
  value,
  hint,
  delta,
  deltaType = "positive",
  icon: IconComponent,
  className,
}: StatCardProps) {
  return (
    <div className={cn("group relative rounded-ap border border-line bg-card p-5 shadow-ap transition hover:border-brand/40 hover:shadow-md", className)}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-faint">{label}</p>
        {IconComponent && (
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-ink-soft group-hover:bg-brand/10 group-hover:text-brand transition-colors">
            <IconComponent className="h-4 w-4" />
          </div>
        )}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <p className="font-display text-3xl font-bold tracking-tight text-ink">{value}</p>
        {delta && (
          <span
            className={cn(
              "text-xs font-semibold",
              deltaType === "positive" && "text-emerald-600",
              deltaType === "warning" && "text-amber-600",
              deltaType === "negative" && "text-red-600",
              deltaType === "neutral" && "text-ink-soft"
            )}
          >
            {delta}
          </span>
        )}
      </div>
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}

