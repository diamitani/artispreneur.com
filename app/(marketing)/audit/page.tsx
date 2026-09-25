import { ArtispreneurAudit } from "@/components/tools/ArtispreneurAudit";

export const metadata = {
  title: "Artispreneur Audit — Business Readiness Score for Independent Artists",
  description:
    "Evaluate your creative business infrastructure across royalties, rights, contracts, and pitch assets in 2 minutes. Get a personalized entrepreneur action plan.",
};

export default function AuditPage() {
  return (
    <div className="min-h-screen py-6 sm:py-12">
      <ArtispreneurAudit />
    </div>
  );
}
