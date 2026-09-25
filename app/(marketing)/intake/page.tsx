import type { Metadata } from "next";
import IntakeWizard from "@/components/intake/IntakeWizard";
import OnboardingWizardStepper from "@/components/intake/OnboardingWizardStepper";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Artist Onboarding & Intake — Artispreneur",
  description:
    "Personalize your music business workspace: genre, career stage, goals, and desk team setup.",
};

interface IntakePageProps {
  searchParams?: { view?: string };
}

export default function IntakePage({ searchParams }: IntakePageProps) {
  const isStepper = searchParams?.view !== "chat";

  return (
    <div className="min-h-screen bg-bg">
      {/* Top toggle bar */}
      <div className="border-b border-line bg-muted/40 py-2.5 px-4 text-center">
        <div className="inline-flex items-center gap-2 text-xs">
          <span className="text-ink-soft">Intake Mode:</span>
          <Link
            href="/intake"
            className={`font-semibold px-2.5 py-1 rounded-md transition ${
              isStepper
                ? "bg-card text-ink shadow-sm border border-line"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            Visual Stepper (5-Step)
          </Link>
          <Link
            href="/intake?view=chat"
            className={`font-semibold px-2.5 py-1 rounded-md transition ${
              !isStepper
                ? "bg-card text-ink shadow-sm border border-line"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            Conversational Interview
          </Link>
        </div>
      </div>

      {isStepper ? <OnboardingWizardStepper /> : <IntakeWizard />}
    </div>
  );
}
