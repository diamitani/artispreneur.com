import type { Metadata } from "next";
import { InvestorsDeck } from "@/components/investors/InvestorsDeck";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Artispreneur — Investor Presentation ($750K Pre-Seed)",
  absoluteTitle: true,
  description:
    "Artispreneur 18-month pre-seed investor presentation: $750,000 YC Post-Money SAFE, live AI music business back office, 10,000 artist emails, and Target Projections to $1.8M–$2.4M ARR.",
  path: "/investors",
});

export default function InvestorsPage() {
  return <InvestorsDeck />;
}
