import type { Metadata } from "next";
import Link from "next/link";
import ShopCatalog from "@/components/shop/ShopCatalog";
import { getShopCategories, getShopItems } from "@/lib/shop/catalog";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Artist Shop · Skills and workflow runs · Artispreneur",
  absoluteTitle: true,
  description:
    "Every Artispreneur skill and workflow run in one shop. Free E.I.N. guided setup and P.R.O. guide first, all skills with All-Access at $20 per month, workflow runs paid per service.",
  path: "/shop",
});

export default function ShopPage() {
  const items = getShopItems();
  const skills = items.filter((i) => i.kind === "skill").length;
  const runs = items.filter((i) => i.kind === "workflow").length;
  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6">
      <header className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">The Artist Shop</p>
        <h1 className="mt-2 font-display text-4xl font-bold text-ink">Skills and workflow runs, one shop</h1>
        <p className="mt-3 text-lg text-ink-soft">
          Start with the first things: <Link href="/register-business" className="font-semibold underline">free E.I.N. guided setup and P.R.O. guide</Link>.
          Then {skills} skills and {runs} workflow runs from your agent team. Free skills stay free, All-Access at $20 per month
          includes every skill, and workflow runs are paid per service where priced. Artie routes your order, the specialist
          desk does the work, and you approve before anything is sent or filed.
        </p>
      </header>
      <ShopCatalog items={items} categories={getShopCategories(items)} />
    </main>
  );
}
