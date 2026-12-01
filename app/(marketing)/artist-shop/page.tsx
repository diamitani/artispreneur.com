import type { Metadata } from "next";
import ArtistShopGrid from "@/components/shop/ArtistShopGrid";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "The Artist Shop · Artispreneur",
  absoluteTitle: true,
  description:
    "Add agents to your AI agent team: free PRO setup, EIN and catalog agents, plus your full team with All-Access. Register with a PRO, register your tracks and claim your royalties.",
  path: "/artist-shop",
});

export default function ArtistShopPublicPage() {
  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6">
      <header className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">The Artist Shop</p>
        <h1 className="mt-2 font-display text-4xl font-bold text-ink">Build your AI agent team</h1>
        <p className="mt-3 text-lg text-ink-soft">Start with the free basics: PRO setup, an EIN and your catalog. Add the rest of your team with All-Access. Every agent saves its finished work to your Vault.</p>
      </header>
      <ArtistShopGrid />
    </main>
  );
}
