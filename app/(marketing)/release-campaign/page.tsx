import CampaignPage from "@/components/marketing/campaign/CampaignPage";
import { pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "Per-Release Campaign · Focused support for one drop",
  description:
    "A campaign scoped to one release: checklist, rollout plan, and paid and earned reach. Waitlist only while pricing is finalized.",
  path: "/release-campaign",
});

export default function ReleaseCampaignPage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  return (
    <CampaignPage
      page="release-campaign"
      chip="Per-release campaign"
      title="One release."
      accent="One focused campaign."
      body="Support scoped to a single drop: the checklist, the rollout, and the reach plan, without a subscription."
      claims={[
        { text: "Release checklist and week-by-week rollout plan, built with the Day-to-Day Manager agent.", status: "planned" },
        { text: "Paid and earned reach plan for the single you are dropping.", status: "planned" },
        { text: "Proposed price: $29 one time per release. Not on sale yet; pricing is finalized before checkout opens.", status: "planned" },
        { text: "The Release plan playbook runs free today inside a free workspace.", status: "live" },
      ]}
      primaryCta={{ label: "Join the waitlist", href: "/signup?utm_campaign=release_campaign&utm_medium=landing" }}
      secondaryCta={{ label: "Run the free release plan", href: "/signup" }}
      footnote="Waitlist interest only: this campaign is planned, not yet purchasable. Joining creates a free account; nothing is charged."
      searchParams={searchParams}
    />
  );
}
