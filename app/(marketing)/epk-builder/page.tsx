import CampaignPage from "@/components/marketing/campaign/CampaignPage";
import { EPK_SIGNUP_HREF } from "@/lib/auth/epk-signup-intent";
import { pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "EPK Builder · Your press kit, built by an agent",
  description:
    "A full electronic press kit: bio, focus track and links, photos, tech rider stub and one-sheet. Free for signed-in members.",
  path: "/epk-builder",
});

export default function EpkBuilderPage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  return (
    <CampaignPage
      page="epk-builder"
      chip="EPK Builder"
      title="A press kit."
      accent="Built for you."
      body="The agent researches you online, drafts the bio and discography, lays out your photos and press, and hands you a press kit you can export as a PDF."
      claims={[
        { text: "Full media kit: bio, focus track and links, photos, tech rider stub, one-sheet.", status: "live" },
        { text: "Free for signed-in members; PDF export verified working today.", status: "live" },
        { text: "Real example EPKs from Meriwether, Luh Kel and Pat Dia are readable on the examples page.", status: "live" },
      ]}
      primaryCta={{ label: "Build your EPK free", href: EPK_SIGNUP_HREF }}
      secondaryCta={{ label: "Read real example EPKs", href: "/epks" }}
      searchParams={searchParams}
    />
  );
}
