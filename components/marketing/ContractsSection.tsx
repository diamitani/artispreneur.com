import Link from "next/link";
import { ArrowRight, CheckCircle, LockKey, PencilSimple, Signature, Sparkle, Warning } from "@phosphor-icons/react/dist/ssr";
import { Eyebrow } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";
import { CONTRACT_COUNT } from "@/lib/contracts/library";
import { HOME_CONTRACTS as C } from "@/lib/contracts/copy";

const ICONS = [Signature, Warning, LockKey, Sparkle] as const;

/** Signing up sends the artist straight into the pre-filled split sheet. */
const SPLIT_SHEET_HREF = `/signup?next=${encodeURIComponent("/app/vault/contracts/new?template=split-sheet")}`;

/**
 * Home page: Music contracts. A feature spotlight between "Everything in one
 * place" and "AI that works for you". The mock document shows where each
 * value comes from instead of inventing an artist, names or percentages.
 */
export function ContractsSection() {
  return (
    <section id={C.id} className="scroll-mt-20">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-16 lg:py-28">
        <div>
          <Eyebrow>{C.eyebrow}</Eyebrow>
          <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">{C.headline}</h2>
          <p className="mt-4 max-w-xl text-lg text-ink-soft">{C.subhead(CONTRACT_COUNT)}</p>

          <ul className="mt-8 divide-y divide-line border-y border-line">
            {C.benefits.map((b, i) => {
              const Icon = ICONS[i];
              return (
                <li key={b.title} className="py-5">
                  <div className="flex items-center gap-3">
                    <Icon className="h-6 w-6 shrink-0 text-brand" aria-hidden="true" />
                    <h3 className="font-display text-lg font-bold text-ink">{b.title}</h3>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{b.body}</p>
                  <Link href={b.href} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                    {b.cta} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href={SPLIT_SHEET_HREF} size="lg">
              {C.primaryCta} <ArrowRight className="h-4 w-4" />
            </ButtonLink>
            <ButtonLink href="/contracts" size="lg" variant="secondary">
              {C.secondaryCta(CONTRACT_COUNT)}
            </ButtonLink>
          </div>
          <p className="mt-5 flex max-w-xl items-start gap-2 text-sm text-ink-soft">
            <LockKey className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" aria-hidden="true" />
            {C.trust}
          </p>
          <p className="mt-2 max-w-xl text-xs text-ink-faint">{C.disclaimer}</p>
        </div>

        {/* Example document */}
        <div className="ap-paper rounded-[24px] border border-line p-4 sm:p-6" role="img" aria-label={`Example: ${C.mock.caption}`}>
          <div className="rounded-2xl border border-line bg-card p-5 shadow-ap sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">{C.mock.caption}</p>
            <p className="mt-2 text-center font-display text-2xl font-bold uppercase tracking-wide text-ink">{C.mock.title}</p>
            <span className="ap-rule mx-auto mt-3" />
            <ul className="mt-5 divide-y divide-line rounded-xl border border-line">
              {C.mock.rows.map((r) => (
                <li key={r.label} className="flex items-center justify-between gap-3 px-3.5 py-3 text-sm">
                  <span className="font-semibold text-ink">{r.label}</span>
                  <span
                    className={
                      r.auto
                        ? "inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-success"
                        : "inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-ink-faint"
                    }
                  >
                    {r.auto ? <CheckCircle className="h-4 w-4" weight="fill" aria-hidden="true" /> : <PencilSimple className="h-4 w-4" aria-hidden="true" />}
                    {r.source}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <Link href="/contracts" className="mt-4 inline-flex items-center gap-1 px-1 text-sm font-semibold text-brand hover:underline">
            See every template <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
