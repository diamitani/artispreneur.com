import Link from "next/link";
import type { Metadata } from "next";
import { RoyaltyProjectionCalculator } from "@/components/tools/RoyaltyProjectionCalculator";
export const metadata: Metadata = { title: "Royalty projection calculator | Artispreneur", description: "Model four royalty streams using your own rates, eligible uses, share and monthly growth assumptions. No lookup, guaranteed income or saved personal data.", alternates: { canonical: "/royalty-calculator" } };
export default function RoyaltyCalculatorPage() {
  return <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6"><p className="text-xs font-semibold uppercase tracking-widest text-brand">P.R.O. Agent · planning tool</p><h1 className="mt-3 font-display text-4xl text-ink sm:text-5xl">What could your royalties look like?</h1><p className="mb-8 mt-4 max-w-2xl text-base leading-relaxed text-ink-soft">Build a transparent scenario across master recording, composition mechanical, composition performance and recording digital-performance rights. Use your own inputs. No sign-in required.</p><RoyaltyProjectionCalculator /><div className="mt-8 flex flex-wrap gap-5 text-sm font-semibold text-brand"><Link href="/royalty-check">Review your registration checklist</Link><Link href="/app/royalties">Prepare a registration plan</Link><Link href="/agents">Meet your artist team</Link></div></div>;
}
