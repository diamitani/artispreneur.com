import type { Metadata } from "next";
import EpkManagerDashboard from "@/components/epk/EpkManagerDashboard";

export const metadata: Metadata = {
  title: "My EPKs & Press Kit Builder",
  description:
    "Generate, customize, and export professional Electronic Press Kits (HTML, PDF, Markdown) with Artie.",
};

export default function EpkDashboardPage() {
  return <EpkManagerDashboard />;
}
