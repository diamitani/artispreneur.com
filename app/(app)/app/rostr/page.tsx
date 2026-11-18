import type { Metadata } from "next";
import { MasterRostrDashboard } from "@/components/rostr/MasterRostrDashboard";

export const metadata: Metadata = {
  title: "Master ROSTR Console · Agent OS",
  description:
    "ROSTR Runtime, Skill Activation & Registration, Saved Workspaces, POP 11-Artifact Generator, Composio Integrations, and Cloudflare Edge Agents.",
};

export const dynamic = "force-dynamic";

export default function RostrConsolePage({
  searchParams,
}: {
  searchParams?: { skill?: string; goal?: string };
}) {
  return (
    <div className="min-h-screen bg-muted/40">
      <MasterRostrDashboard
        initialSkillSlug={searchParams?.skill}
        initialGoal={searchParams?.goal}
      />
    </div>
  );
}
