import type { Metadata } from "next";
import IntakeWizard from "@/components/intake/IntakeWizard";

export const metadata: Metadata = {
  title: "Artist Onboarding & Intake — Artispreneur",
  description:
    "Personalize your music business workspace: genre, career stage, goals, and desk team setup.",
};

export default function IntakePage() {
  return (
    <div className="min-h-screen bg-bg">
      <IntakeWizard />
    </div>
  );
}
