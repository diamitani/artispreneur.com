import type { Metadata } from "next";
import { ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { Card, Notice, PageHeader } from "@/components/ui/primitives";
import NewRunForm from "@/components/royalties/NewRunForm";
import SavedCards from "@/components/royalties/SavedCards";
import { DESTINATIONS, apiSummary } from "@/lib/royalties/destinations";
import { getRequestUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "PRO & royalties · Artispreneur",
  description: "Register with a PRO, register your songs and claim royalties, with your tax ID kept in a secure vault.",
};
export const dynamic = "force-dynamic";

export default async function RoyaltiesPage({ searchParams }: { searchParams: { destination?: string; purpose?: string; card?: string } }) {
  const user = await getRequestUser();
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader eyebrow="Your AI agent team" title="PRO & royalties" description="Your Release Manager plans each registration; you review and confirm; the runner fills the portal." />
      {searchParams.card === "saved" && <Notice>Card saved with Stripe.</Notice>}
      {!user ? (
        <Notice tone="warn">Sign in to start a registration.</Notice>
      ) : (
        <Card className="p-6">
          <NewRunForm initialDestination={searchParams.destination} initialPurpose={searchParams.purpose} />
        </Card>
      )}
      {user && (
        <Card className="p-6">
          <h2 className="mb-3 text-lg font-semibold">Saved cards</h2>
          <SavedCards />
        </Card>
      )}
      <Card className="p-6">
        <h2 className="mb-3 text-lg font-semibold">What each portal allows</h2>
        <ul className="space-y-2 text-sm">
          {DESTINATIONS.map((d) => (
            <li key={d.id}><span className="font-semibold">{d.name}</span> — {apiSummary(d).replace(`${d.name}: `, "")} <span className="text-ink-soft">{d.feeNote}</span></li>
          ))}
        </ul>
      </Card>
      <p className="flex items-start gap-2 text-sm text-ink-soft">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" />
        Your SSN/TIN is encrypted and vaulted, masked in every screenshot and log, and only typed after you confirm. Your card stays with Stripe.
      </p>
    </div>
  );
}
