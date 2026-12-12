import CampaignPage from "@/components/marketing/campaign/CampaignPage";
import { pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "All-Access · Every agent, every skill, $20/month",
  description:
    "All-Access includes every skill and download, all 7 team agents, the directory CSV export and the full Academy. $20/month, billed monthly, cancel anytime.",
  path: "/all-access",
});

export default function AllAccessPage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  return (
    <CampaignPage
      page="all-access"
      chip="All-Access"
      title="Your full team."
      accent="Every skill included."
      body="Every skill and download, all 7 team agents, the directory CSV export and the full Academy. One monthly price, cancel anytime."
      claims={[
        { text: "$20/month, billed monthly, cancel anytime.", status: "live" },
        { text: "Every Artist Shop skill and every download included.", status: "live" },
        { text: "All 7 team agents, directory CSV export and the full Academy.", status: "live" },
        { text: "AI usage is your own key (free) or credits at model cost plus 30%. The free plan includes 20 assistant messages a day on free models.", status: "live" },
      ]}
      primaryCta={{ label: "Start free, upgrade when ready", href: "/signup" }}
      secondaryCta={{ label: "Compare plans", href: "/pricing" }}
      searchParams={searchParams}
    />
  );
}
