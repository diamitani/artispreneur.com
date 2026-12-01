import type { Metadata } from "next";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { StartYourLabel } from "@/components/label/StartYourLabel";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Start Your Own Label — sole proprietor to LLC, EIN, bank account",
  description:
    "A step-by-step path to launch your own record label: pick a name, choose sole proprietor or LLC, get your free EIN, open a business bank account, and operate like a label.",
  path: "/label",
});

export default function LabelPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading
        as="h1"
        eyebrow="Start Your Label"
        title="Run your music like a label. Start cheap, upgrade when it earns."
        sub="Begin as a sole proprietor with a DBA, a free EIN, and a business bank account. Switch to an LLC when you sign artists or the money gets real. Tick things off as you go."
        className="mb-8"
      />
      <StartYourLabel />
    </div>
  );
}
