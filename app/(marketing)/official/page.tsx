import type { Metadata } from "next";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { GetOfficial } from "@/components/official/GetOfficial";

export const metadata: Metadata = {
  title: "Get Official — free EIN, LLC, business bank account, PRO and claim your tracks",
  description:
    "Turn your music into a real business in one sitting. Get your free EIN straight from IRS.gov, optionally form an LLC, open a business bank account, join a PRO and claim your tracks. No account needed.",
  alternates: { canonical: "/official" },
};

export default function OfficialPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading
        eyebrow="Get Official"
        title="Make your music a real business. Today."
        sub="Your free EIN from the IRS, an optional LLC, a business bank account, a PRO, and your tracks registered and claimed. We send you straight to the official sites and keep your checklist. No account needed."
        className="mb-8"
      />
      <GetOfficial />
    </div>
  );
}
