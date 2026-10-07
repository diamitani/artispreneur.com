import type { Metadata } from "next";
import { ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { loadRecordForPage } from "@/lib/record-page";
import { createServiceClient } from "@/lib/supabase/server";
import { identityWithRecordDefaults } from "@/lib/contracts/prefill";
import { loadBusinessIdentity } from "@/lib/vault/contracts";
import { getSection } from "@/lib/ia";
import { Card, Notice, PageHeader, SubNav } from "@/components/ui/primitives";
import IdentityForm from "@/components/vault/IdentityForm";

export const metadata: Metadata = {
  title: "Business identity · The Artist Vault",
  description: "Your legal name, company, address and PRO details, saved once and used to pre-fill every contract.",
};

export const dynamic = "force-dynamic";

export default async function IdentityPage() {
  const { record, userId, email } = await loadRecordForPage();
  const section = getSection("vault");
  const loaded = userId ? await loadBusinessIdentity(createServiceClient(), userId) : null;
  const identity = loaded
    ? identityWithRecordDefaults(loaded.identity, { artistName: record?.artistName, city: record?.profile?.city, email })
    : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="The Artist Vault"
        title="Business identity"
        description="Type these once. Every contract you create in the Vault is pre-filled with them."
      />
      <SubNav label="Vault pages" active="/app/vault/identity" items={section.links.map((l) => ({ href: l.href, label: l.label }))} />
      {loaded && !loaded.ready && <Notice tone="warn">Business identity storage isn’t set up yet. Apply migration 024 in Supabase.</Notice>}
      {!identity ? (
        <Notice tone="warn">Sign in to edit your business identity.</Notice>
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
