import CampaignPage from "@/components/marketing/campaign/CampaignPage";
import { pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "Directory Download · The industry directory as a CSV",
  description:
    "A one-time CSV export of the Artispreneur industry directory: verified contacts you can search free today, unlocked for bulk export without a subscription.",
  path: "/directory-download",
});

export default function DirectoryDownloadPage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  return (
    <CampaignPage
      page="directory-download"
      chip="Directory download"
      title="The whole directory."
      accent="As one CSV."
      body="A one-time verified-contact export of the industry directory: unlock contacts and bulk export without a subscription."
      claims={[
        { text: "The industry directory is searchable free today, signed in or not.", status: "live" },
        { text: "One-time CSV / verified contact export for $19.99, no subscription needed.", status: "planned" },
        { text: "All-Access members already get the directory CSV export included.", status: "live" },
      ]}
      primaryCta={{ label: "Search the directory free", href: "/directory" }}
      secondaryCta={{ label: "Get All-Access instead", href: "/all-access" }}
      footnote="The one-time $19.99 export is planned and not on sale yet; the CTA above uses the free live directory today."
      searchParams={searchParams}
    />
  );
}
