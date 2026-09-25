import type { Metadata } from "next";
import IntakeWizard from "@/components/intake/IntakeWizard";

export const metadata: Metadata = {
  title: "Meet your AI Artist Manager — Artispreneur",
  description:
    "Take the 5-minute intake questionnaire — genre, career stage, goals — and personalize your Workspace desk agents. Then pick a First Session skill.",
};

export default function IntakePage() {
  return <IntakeWizard />;
}
