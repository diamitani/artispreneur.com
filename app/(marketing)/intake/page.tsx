import type { Metadata } from "next";
import IntakeWizard from "@/components/intake/IntakeWizard";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Artist Onboarding & Intake — Artispreneur",
  absoluteTitle: true,
  description:
    "Personalize your music business workspace: genre, career stage, goals, and team setup.",
  path: "/intake",
});

export default function IntakePage({ searchParams }: { searchParams?: { continue?: string | string[] } }) {
  return (
    <div className="min-h-screen bg-bg">
      <IntakeWizard intent={searchParams?.continue} />
    </div>
  );
}
