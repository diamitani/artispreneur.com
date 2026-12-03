import { Scales } from "@phosphor-icons/react/dist/ssr";
import { ATTORNEY_NOTICE, RISK_LEVEL_LABELS, type ContractReview, type RiskLevel } from "@/lib/contracts/review";
import { cn } from "@/lib/utils";

const DOT: Record<RiskLevel, string> = { red: "bg-brand", yellow: "bg-gold", green: "bg-success" };
const PILL: Record<RiskLevel, string> = {
  red: "border-[#f3c9cb] bg-[#fdf0f0] text-brand-deep",
  yellow: "border-[#f1dc8a] bg-gold-soft text-gold-ink",
  green: "border-[#bfe3cb] bg-[#effaf2] text-success",
};

export function RiskPill({ level, className }: { level: RiskLevel; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em]", PILL[level], className)}>
      <span className={cn("h-2 w-2 rounded-full", DOT[level])} aria-hidden="true" />
      {RISK_LEVEL_LABELS[level]}
    </span>
  );
}

/**
 * The result of a contract scan: overall level, then each flag with why it
 * matters and what to ask for. `compact` drops the excerpts and the green
 * (standard) clauses, for the sidebar of a contract page.
 */
export default function RiskFlags({ review, compact = false }: { review: ContractReview; compact?: boolean }) {
  const order: RiskLevel[] = ["red", "yellow", "green"];
  const flags = order.flatMap((level) => review.flags.filter((f) => f.level === level && (!compact || level !== "green")));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <RiskPill level={review.overall} />
        <span className="text-sm text-ink-soft">
          {review.red} high risk · {review.yellow} to check · {review.green} standard
        </span>
      </div>

      {flags.length === 0 ? (
        <p className="text-sm text-ink-soft">
          {compact ? "No high-risk or watch-for phrases found in this text." : "No risky phrases found. Still read every line before you sign."}
        </p>
      ) : (
        <ul className="space-y-3">
          {flags.map((f) => (
            <li key={f.id} className={cn("rounded-ap border border-line bg-card", compact ? "p-3" : "p-4")}>
              <p className="flex items-start gap-2 text-sm font-semibold text-ink">
                <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", DOT[f.level])} aria-hidden="true" />
                <span>
                  <span className="sr-only">{RISK_LEVEL_LABELS[f.level]}: </span>
                  {f.label}
                  {f.count > 1 && <span className="font-normal text-ink-faint"> · {f.count} times</span>}
                </span>
              </p>
              <p className="mt-1 pl-4 text-sm text-ink-soft">{f.why}</p>
              <p className="mt-1 pl-4 text-sm text-ink">
                <span className="font-semibold">Ask for: </span>
                {f.ask}
              </p>
              {!compact && <p className="mt-2 ml-4 rounded-md bg-muted px-3 py-2 font-mono text-xs leading-relaxed text-ink-soft">{f.excerpt}</p>}
            </li>
          ))}
        </ul>
      )}

      {review.attorneyRecommended && (
        <p className="flex items-start gap-2 rounded-ap border border-[#f1dc8a] bg-gold-soft px-3 py-2.5 text-xs leading-relaxed text-ink">
          <Scales className="mt-0.5 h-4 w-4 shrink-0 text-gold-ink" weight="fill" />
          <span>
            <span className="font-semibold">Attorney review recommended. </span>
            {ATTORNEY_NOTICE}
          </span>
        </p>
      )}
    </div>
  );
}
