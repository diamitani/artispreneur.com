import type { Metadata } from "next";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { GetOfficial } from "@/components/official/GetOfficial";

export const metadata: Metadata = {
  title: "Get Official — free EIN, LLC, business bank account, PRO and claim your tracks",
  description:
    "Plan your U.S. music business setup. Get EIN information straight from IRS.gov, compare optional entity and bank choices, and review relevant royalty registrations. Eligibility, fees and completion times vary. No account needed.",
  alternates: { canonical: "/official" },
};

export default function OfficialPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading
        eyebrow="Get Official"
        title="Plan your music business setup."
        sub="U.S.-focused educational checklist, not a requirement that every artist needs an EIN or company. Review official eligibility, fees and terms before applying. Requirements outside the U.S. differ. No account needed."
        className="mb-8"
      />
      <GetOfficial />
    </div>
  );
}
