import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, ChatText, Handshake, Lightning, Signature, UsersThree } from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import AgentSkillsMarketplace from "@/components/marketplace/AgentSkillsMarketplace";
import ArtistShopGrid from "@/components/shop/ArtistShopGrid";
import { loadRecordForPage } from "@/lib/record-page";
import { getProfile } from "@/lib/entitlements";
import { asTier, type Tier } from "@/lib/tiers";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { PROMPT_COUNT } from "@/lib/prompts";
import { MARKETPLACE_SKILL_COUNT } from "@/lib/products";
import { CONTRACT_COUNT } from "@/lib/contracts/library";
import { PRODUCT_AREAS } from "@/lib/brand";
import { getSection } from "@/lib/ia";
import { PageHeader, SubNav } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: PRODUCT_AREAS.shop.name,
  description: PRODUCT_AREAS.shop.description,
};

const SHELVES: { icon: Icon; name: string; body: string; href: string; cta: string }[] = [
  { icon: Lightning, name: "Tools", body: `${MARKETPLACE_SKILL_COUNT} tools that finish one job and save the result to your Vault. Free for members.`, href: "#skills", cta: "Browse below" },
  { icon: Signature, name: "Contract templates", body: `${CONTRACT_COUNT} music agreements, pre-filled from your Vault: split sheets, beat leases, management and more.`, href: "/app/vault/contracts/new", cta: "Pick a template" },
  { icon: Handshake, name: "Services", body: "A human expert for what agents can't do. Request one and we'll set it up.", href: "/app/shop/services", cta: "Request a service" },
  { icon: UsersThree, name: "Industry directory", body: "Curators, venues, press and labels. Save contacts straight into your Vault.", href: "/app/shop/directory", cta: "Open directory" },
  { icon: ChatText, name: "Prompts", body: `${PROMPT_COUNT} ready-to-run prompts. Run one with Artie or copy it anywhere.`, href: "/prompts", cta: "Open prompts" },
  { icon: BookOpen, name: "Academy", body: "Courses and lessons that explain how the industry actually works.", href: "/academy", cta: "Open Academy" },
];

async function currentTier(): Promise<Tier | null> {
  try {
    const { userId } = await loadRecordForPage();
    if (!userId || !isSupabaseConfigured()) return null;
    const profile = await getProfile(createServiceClient(), userId);
    return asTier(profile?.tier);
  } catch {
    return null;
  }
}

export const dynamic = "force-dynamic";

export default async function ShopPage() {
  const section = getSection("shop");
  const tier = await currentTier();
  return (
    <div className="space-y-8">
      <div className="mx-auto max-w-7xl space-y-6 px-4 pt-8 sm:px-6 sm:pt-10">
        <PageHeader
          eyebrow={PRODUCT_AREAS.shop.name}
          title={PRODUCT_AREAS.shop.tagline}
          description={PRODUCT_AREAS.shop.description}
          actions={
            <ButtonLink href="/connect/services/new" variant="secondary">
              List your rates
            </ButtonLink>
          }
        />
        <SubNav label="Shop pages" active="/app/shop" items={section.links.map((l) => ({ href: l.href, label: l.label }))} />
        <ArtistShopGrid userTier={tier} />
        <h2 className="pt-4 font-display text-2xl font-bold text-ink">More in the shop</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SHELVES.map((s) => (
            <li key={s.name}>
              <Link href={s.href} className="ap-card ap-card-interactive group flex h-full flex-col p-5">
                <s.icon className="h-6 w-6 text-brand" weight="duotone" aria-hidden />
                <span className="mt-2 font-display text-lg font-bold text-ink">{s.name}</span>
                <span className="mt-1 flex-1 text-sm text-ink-soft">{s.body}</span>
                <span className="mt-3 text-sm font-semibold text-brand group-hover:underline">{s.cta}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-3 rounded-ap border border-line bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-ink">Hire talent or sell your own services</p>
            <p className="text-sm text-ink-soft">Features, session players, producers and studios, paid out through Stripe Connect.</p>
          </div>
          <ButtonLink href="/marketplace" variant="secondary" size="sm">Explore the music economy</ButtonLink>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col gap-3 rounded-ap border border-gold/60 bg-gold-soft/50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-lg font-bold text-ink">Take it with you</p>
            <p className="text-sm text-ink-soft">
              Every skill and prompt, with ready-made setups for ChatGPT, Claude, Cursor and more. Included with All-Access; single agents and skills are in the Artist Shop downloads.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <a
              href="/api/skills/export-all"
              className="inline-flex items-center justify-center rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep"
            >
              Download everything (.zip)
            </a>
            <a
              href="/marketplace?tab=downloads"
              className="inline-flex items-center justify-center rounded-ap border border-brand px-5 py-2.5 text-sm font-semibold text-brand transition hover:bg-brand hover:text-white"
            >
              Agents &amp; skills to download
            </a>
          </div>
        </div>
      </div>
      <div id="skills">
        <AgentSkillsMarketplace
          title="Tools"
          subtitle="Pick a job. The right agent runs it with you and saves the finished work to your Vault."
        />
      </div>
    </div>
  );
}
