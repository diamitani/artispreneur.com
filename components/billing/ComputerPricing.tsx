import { quoteComputerTask } from '@/lib/computer-use/pricing';
export function ComputerPricing() {
  return <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap" aria-labelledby="computer-pricing">
    <h2 id="computer-pricing" className="font-display text-lg">Computer use: paid credits only (planned)</h2>
    <p className="mt-2 text-sm text-ink-soft">Not available yet. Free usage, BYOK and subscription credits will not cover computer time. Proposed compute-only rates for a 2-vCPU, 4-GiB workspace:</p>
    <ul className="mt-3 space-y-1 text-sm">{[60,600,1800].map(seconds => <li key={seconds}>Up to {seconds / 60} minutes: {quoteComputerTask(seconds).reservedCredits} prepaid credits held before starting.</li>)}</ul>
    <p className="mt-3 text-sm text-ink-soft">Proposed prices use vendor cost divided by 0.70, rounded up once per task. Model tokens and other paid resources are extra and need their own prepaid limit. Unused reserved credits return after verified usage. Final rates and launch are not approved.</p>
  </section>;
}
