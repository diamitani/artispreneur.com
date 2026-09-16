import type { Metadata } from "next";
import IntakeWizard from "@/components/intake/IntakeWizard";

export const metadata: Metadata = {
  title: "Meet your AI Artist Manager — Artispreneur",
  description:
    "Take the 5-minute intake and get your personalized artist roadmap — PRO setup, EPK, booking, and press, powered by your AI Artist Manager.",
};

export default function IntakePage() {
  return <IntakeWizard />;
}
