import Link from "next/link";
import type { Metadata } from "next";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { RoyaltyHealthCheck } from "@/components/tools/RoyaltyHealthCheck";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Free Royalty Health Check — find songs that aren't collecting royalties",
  description:
    "Send us your songs and we'll check them against the public PRO, The MLC and SoundExchange databases, then email you what's missing and exactly how to fix it. Free, no account needed.",
  path: "/royalty-check",
});

export default function RoyaltyCheckPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading
        as="h1"
        eyebrow="Free Royalty Health Check"
        title="Find out if your songs are missing royalties."
        sub="One song earns from four different places, and each needs its own registration. Tell us your songs and setup. You'll see the likely gaps right away, plus a live ISRC check against the public MusicBrainz database. Then we check every song by hand in the PRO, MLC and SoundExchange databases and email you what's missing and how to fix it."
        className="mb-8"
      />
      <p className="mb-6 text-sm"><Link className="font-semibold text-brand underline" href="/royalty-calculator">Model your royalties using your own assumptions</Link>. No lookup or guaranteed earnings.</p>
      <RoyaltyHealthCheck />
    </div>
  );
}
