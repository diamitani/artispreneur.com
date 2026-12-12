import Link from "next/link";
import { notFound } from "next/navigation";
import CampaignPage from "@/components/marketing/campaign/CampaignPage";
import { getMarketplaceSkillProducts, type Product } from "@/lib/products";
import { pageMetadata } from "@/lib/seo/site";

function slugifyDepartment(name: string): string {
  return name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** The first four Artist Shop departments, in catalog order, among the
 * marketplace skills. Subscriptions are plans, not shop departments. */
function shopDepartments(): { slug: string; name: string; skills: Product[] }[] {
  const skills = getMarketplaceSkillProducts();
  const order: string[] = [];
  for (const s of skills) if (!order.includes(s.department)) order.push(s.department);
  return order.slice(0, 4).map((name) => ({
    name,
    slug: slugifyDepartment(name),
    skills: skills.filter((s) => s.department === name),
  }));
}

function priceLabel(p: Product): string {
  if (p.availability === "planned") return "Planned";
  if (!p.amountCents) return "Free";
  return `$${(p.amountCents / 100).toFixed(p.amountCents % 100 ? 2 : 0)}`;
}

export function generateStaticParams() {
  return shopDepartments().map((d) => ({ department: d.slug }));
}

export function generateMetadata({ params }: { params: { department: string } }) {
  const dept = shopDepartments().find((d) => d.slug === params.department);
  if (!dept) return {};
  return pageMetadata({
    title: `${dept.name} · Artist Shop`,
    description: `${dept.name} agents in the Artist Shop: ${dept.skills.map((s) => s.name).join(", ")}. Free basics with an account; the full team with All-Access.`,
    path: `/artist-shop/d/${dept.slug}`,
  });
}

export default function ArtistShopDepartmentPage({
  params,
  searchParams,
}: {
  params: { department: string };
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const dept = shopDepartments().find((d) => d.slug === params.department);
  if (!dept) notFound();
  return (
    <CampaignPage
      page={`artist-shop-${dept.slug}`}
      chip={`Artist Shop · ${dept.name}`}
      title={dept.name + "."}
      accent="Handled by your team."
      body={`${dept.skills.length} agent${dept.skills.length === 1 ? "" : "s"} in the ${dept.name} department. Every agent saves its finished work to your Vault.`}
      claims={dept.skills.slice(0, 8).map((s) => ({
        text: `${s.name} (${priceLabel(s)}): ${s.blurb}`,
        status: s.availability === "planned" ? ("planned" as const) : ("live" as const),
      }))}
      primaryCta={{ label: "Start free", href: "/signup" }}
      secondaryCta={{ label: "Browse the Artist Shop", href: "/artist-shop" }}
      footnote={
        <>
          Prices shown are the catalog prices; checkout confirms the final total before anything is charged.{" "}
          <Link href="/pricing" className="underline">
            See plans
          </Link>
          .
        </>
      }
      searchParams={searchParams}
    />
  );
}
