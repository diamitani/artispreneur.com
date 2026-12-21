/**
 * Artist shop marketplace catalog: every real skill in the master agent
 * (lib/skills/catalog) plus every workflow run in the order desk
 * (lib/register-business/marketplace). Nothing invented: free skills are
 * the free-agent skills, the rest are included with All-Access, EPK keeps
 * its artistepks.com pricing, workflow runs keep their honest price status.
 */
import { getSkills } from "@/lib/skills/catalog";
import { MARKETPLACE_SERVICES, priceLabel } from "@/lib/register-business/marketplace";
import { SHOP_AGENTS, startHref } from "@/lib/shop/agents";

export type ShopKind = "skill" | "workflow";
export interface ShopItem {
  slug: string; kind: ShopKind; name: string; category: string;
  blurb: string; deliverable: string; priceLabel: string; free: boolean;
  desk: string; href: string; cta: string;
}

const FREE_SKILLS = new Set(
  SHOP_AGENTS.filter((a) => a.tier === "free").flatMap((a) => a.skills.map((s) => s.slug)),
);
// E.I.N. and P.R.O. first, then the rest of the free basics, then All-Access.
const FIRST = ["get-ein", "register-with-pro", "ein-guided-setup", "pro-guide"];

export function getShopItems(): ShopItem[] {
  const skills: ShopItem[] = getSkills().map((s) => {
    const free = FREE_SKILLS.has(s.slug);
    const epk = s.slug === "create-an-epk";
    return {
      slug: s.slug, kind: "skill", name: s.name, category: s.category,
      blurb: s.tagline, deliverable: s.deliverables[0] ?? s.blurb,
      priceLabel: epk ? "$19.99 / $29 at artistepks.com" : free ? "Free" : "All-Access · $20/mo",
      free, desk: s.desk,
      href: epk ? "https://artistepks.com" : startHref(s.slug),
      cta: epk ? "Get your EPK" : free ? "Start free" : "Start skill",
    };
  });
  const runs: ShopItem[] = MARKETPLACE_SERVICES.map((s) => ({
    slug: s.slug, kind: "workflow", name: s.name, category: s.category,
    blurb: s.outcome, deliverable: s.deliverable,
    priceLabel: priceLabel(s), free: s.priceStatus === "free",
    desk: "Order desk",
    href: s.href === "/marketplace" ? startHref(s.slug) : s.href,
    cta: s.priceStatus === "free" ? "Start free" : "Order this run",
  }));
  const rank = (i: ShopItem) => {
    const f = FIRST.indexOf(i.slug);
    return f >= 0 ? f : i.free ? 10 : 20;
  };
  return [...skills, ...runs].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

export function getShopCategories(items: ShopItem[]): string[] {
  return Array.from(new Set(items.map((i) => i.category))).sort();
}

export function filterShopItems(items: ShopItem[], q: string, category: string, kind: string): ShopItem[] {
  const needle = q.trim().toLowerCase();
  return items.filter((i) =>
    (category === "All" || i.category === category) &&
    (kind === "All" || i.kind === kind) &&
    (!needle || `${i.name} ${i.blurb} ${i.category} ${i.deliverable}`.toLowerCase().includes(needle)));
}
