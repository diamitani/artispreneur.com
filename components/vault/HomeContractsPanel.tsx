import { Signature } from "@phosphor-icons/react/dist/ssr";
import { ButtonLink } from "@/components/ui/button";
import { Panel } from "@/components/console/kit";
import { APP_HOME_CONTRACTS as C } from "@/lib/contracts/copy";

/**
 * Signed-in Home: Contracts. Three states, each with one clear next step:
 *   - has contracts      → count + open them
 *   - songs, no contract → nudge to lock in splits (the 5-minute win)
 *   - neither            → one-line intro
 * `null` counts mean the read failed or migration 024 isn't applied: say so
 * plainly instead of showing a fake zero.
 */
export function HomeContractsPanel({ contractCount, trackCount }: { contractCount: number | null; trackCount: number | null }) {
  const unavailable = contractCount === null;
  const hasContracts = (contractCount ?? 0) > 0;
  const nudge = !unavailable && !hasContracts && (trackCount ?? 0) > 0;

  return (
    <Panel
      title={C.title}
      action={
        !unavailable ? (
          <ButtonLink href={hasContracts ? "/app/vault/contracts" : "/app/vault/contracts/new"} size="sm" variant="secondary">
            {hasContracts ? C.open : C.browse}
          </ButtonLink>
        ) : undefined
      }
    >
      <div className="flex items-start gap-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-muted text-brand" aria-hidden="true">
          <Signature className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          {unavailable ? (
            <p className="text-sm text-ink-soft">{C.unavailable}</p>
          ) : hasContracts ? (
            <>
              <p className="font-semibold text-ink">{C.summary(contractCount!)}</p>
              <p className="mt-1 text-sm text-ink-soft">{C.intro}</p>
              <ButtonLink href="/app/vault/contracts/new" size="sm" className="mt-3">
                {C.create}
              </ButtonLink>
            </>
          ) : nudge ? (
            <>
              <p className="text-sm text-ink">{C.nudge(trackCount!)}</p>
              <ButtonLink href="/app/vault/contracts/new?template=split-sheet" size="sm" className="mt-3">
                {C.nudgeCta}
              </ButtonLink>
            </>
          ) : (
            <p className="text-sm text-ink-soft">{C.intro}</p>
          )}
        </div>
      </div>
    </Panel>
  );
}
