import type { Metadata } from "next";
import { Suspense } from "react";
import { MarketplacePage } from "@/components/marketplace/MarketplacePage";

export const metadata: Metadata = {
  title: "Marketplace: hire music pros, download AI agents | Artispreneur",
  description: "Book producers, vocalists, engineers and studios through Stripe, or download Artispreneur's music business agents and skills for Claude, ChatGPT, Cursor and Grok.",
};

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <MarketplacePage />
    </Suspense>
  );
}
