import { Check } from "@phosphor-icons/react/dist/ssr";
import { CONTRACT_STEPS, contractStepIndex } from "@/lib/contracts/review";
import { cn } from "@/lib/utils";

/** Where this contract is in Draft → Final → Sent → Signed, and the one thing to do next. */
export default function ContractSteps({ status }: { status: string }) {
  const current = contractStepIndex(status);
  if (current < 0) {
    return <p className="ap-no-print rounded-ap border border-line bg-muted px-4 py-3 text-sm text-ink-soft">Archived. Change the status to bring it back.</p>;
  }
  return (
    <div className="ap-no-print rounded-ap border border-line bg-card p-4">
      <ol className="grid grid-cols-4 gap-2" aria-label="Contract progress">
        {CONTRACT_STEPS.map((s, i) => {
          const done = i < current || (i === current && s.status === "signed");
          const here = i === current;
          return (
            <li key={s.status} className="flex min-w-0 flex-col items-center gap-1.5 text-center" aria-current={here ? "step" : undefined}>
              <span className="flex w-full items-center">
                <span className={cn("h-0.5 flex-1", i === 0 ? "bg-transparent" : i <= current ? "bg-brand" : "bg-line")} />
                <span
                  className={cn(
                    "grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-xs font-bold",
                    done ? "border-brand bg-brand text-white" : here ? "border-brand bg-card text-brand" : "border-line bg-card text-ink-faint",
                  )}
                >
                  {done ? <Check className="h-4 w-4" weight="bold" /> : i + 1}
                </span>
                <span className={cn("h-0.5 flex-1", i === CONTRACT_STEPS.length - 1 ? "bg-transparent" : i < current ? "bg-brand" : "bg-line")} />
              </span>
              <span className={cn("truncate text-xs font-semibold", here ? "text-ink" : "text-ink-faint")}>{s.label}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 border-t border-line pt-3 text-sm text-ink">
        <span className="font-semibold">Next: </span>
        {CONTRACT_STEPS[current].next}
      </p>
    </div>
  );
}
