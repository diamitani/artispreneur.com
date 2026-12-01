import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { EntityFormation } from "@/components/label/EntityFormation";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Form Your Label — LLC or C corp, operating agreement, bylaws, state filing",
  description:
    "Pick LLC or C corporation, file directly with your state, or hand off to a formation service. Draft a starter operating agreement or bylaws in your browser.",
  path: "/label/entity",
});

export default function LabelEntityPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading
        as="h1"
        eyebrow="Make it official"
        title="Form your label's company and draft its rulebook."
        sub="Choose an LLC or C corporation, go straight to your state's filing office (or use a formation service), then generate the internal documents your bank and partners will ask for."
        className="mb-4"
      />
      <p className="mb-8 text-sm text-ink-soft">
        <Link href="/label" className="font-semibold text-brand hover:underline">← Back to Start Your Label</Link>
      </p>
      <EntityFormation />
    </div>
  );
}
