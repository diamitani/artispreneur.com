import type { Metadata } from "next";
import { ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { loadRecordForPage } from "@/lib/record-page";
import { createServiceClient } from "@/lib/supabase/server";
import { identityWithRecordDefaults } from "@/lib/contracts/prefill";
import { loadBusinessIdentity } from "@/lib/vault/contracts";
import { Card, Notice, PageHeader } from "@/components/ui/primitives";
import IdentityForm from "@/components/vault/IdentityForm";

export const metadata: Metadata = {
  title: "Business details",
  description: "Your legal name, company, address and PRO details, saved once and used to pre-fill every contract.",
};

export const dynamic = "force-dynamic";

export default async function IdentityPage() {
  const { record, userId, email } = await loadRecordForPage();
  const loaded = userId ? await loadBusinessIdentity(createServiceClient(), userId) : null;
  const identity = loaded
    ? identityWithRecordDefaults(loaded.identity, { artistName: record?.artistName, city: record?.profile?.city, email })
    : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="Contracts"
        title="Business details"
        description="Type these once. Every contract you create is pre-filled with them."
      />

      {loaded && !loaded.ready && <Notice tone="warn">Business details storage isn’t set up yet. Apply migration 024 in Supabase.</Notice>}
      {!identity ? (
        <Notice tone="warn">Sign in to edit your business details.</Notice>
      ) : (
        <Card className="p-6">
          <IdentityForm initial={identity} />
        </Card>
      )}
      <p className="flex items-start gap-2 text-sm text-ink-soft">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" />
        Private to you. Stored on your account only, never shown on public pages, and never shared with other artists.
      </p>
    </div>
  );
}
