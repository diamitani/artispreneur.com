import type { Metadata } from "next";
import StagecraftDashboard from "@/components/stagecraft/StagecraftDashboard";

export const metadata: Metadata = {
  title: "Stagecraft",
  description: "Book venues for your shows, or list your venue and answer booking requests.",
};

/** /app/stagecraft — signed in only (the (app) layout handles that). */
export default function StagecraftPage({ searchParams }: { searchParams: { tab?: string; deposit?: string; payouts?: string } }) {
  const tab = searchParams.tab === "venue" || searchParams.tab === "inbox" ? searchParams.tab : "requests";
  return <StagecraftDashboard initialTab={tab} depositResult={searchParams.deposit ?? null} payoutsResult={searchParams.payouts ?? null} />;
}
