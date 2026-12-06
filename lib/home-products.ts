import { getSkill } from "@/lib/skills/catalog";

export type ProductTabDef = {
  id: string;
  label: string;
  title: string;
  blurb: string;
  slugs: string[];
  link: { href: string; label: string };
  examples?: boolean;
};

/** The products on the homepage. Every slug is a real playbook (tests/home-products.test.ts); every link is a real page. */
export const PRODUCT_TABS: ProductTabDef[] = [
  { id: "epk", label: "EPK", title: "Press kits that open doors", blurb: "A press kit built for the person reading it, saved to your Vault.", slugs: ["create-an-epk", "write-brand-guidelines"], link: { href: "/epks", label: "See example EPKs" }, examples: true },
  { id: "contracts", label: "Contracts", title: "Know what you sign", blurb: "Split sheets and contract explainers in plain English, kept with your catalog.", slugs: ["create-split-sheet-agreement", "contract-intake"], link: { href: "/split-sheets", label: "Send a split sheet" } },
  { id: "catalogue", label: "Catalogue", title: "Your songs, one catalog", blurb: "Upload tracks, check metadata and keep splits attached to every song.", slugs: ["upload-track-to-catalogue", "extract-metadata-from-track"], link: { href: "/catalog", label: "See the catalog" } },
  { id: "registration", label: "Business registration", title: "Make it official", blurb: "Guided EIN and LLC steps, with the state fees called out separately.", slugs: ["get-ein", "create-llc", "legal-business-checklist"], link: { href: "/free", label: "Start the free setup" } },
  { id: "pro", label: "PRO registration", title: "Get paid for plays", blurb: "Register with a PRO and claim the tracks you are owed on.", slugs: ["register-with-pro", "claim-tracks-with-pro"], link: { href: "/services/register-with-pro", label: "Open PRO registration" } },
  { id: "finance", label: "Royalties & finance", title: "See what is collecting", blurb: "Track royalties across platforms and check what your catalog is worth.", slugs: ["track-royalties-on-dsps"], link: { href: "/royalty-check", label: "Run the royalty health check" } },
];

export function productTabData() {
  return PRODUCT_TABS.map((t) => ({
    ...t,
    cards: t.slugs.map((slug) => {
      const sk = getSkill(slug)!;
      return { slug, name: sk.name, tagline: sk.tagline, price: sk.price, deliverables: sk.deliverables.slice(0, 3), href: `/services/${slug}` };
    }),
  }));
}
