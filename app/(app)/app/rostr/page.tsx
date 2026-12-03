import type { Metadata } from "next";
import { MasterRostrDashboard } from "@/components/rostr/MasterRostrDashboard";
import { isAdmin } from "@/lib/admin";

export const metadata: Metadata = {
  title: "Artist tools · Agent OS",
  description:
    "artist workspace, Skill Activation & Registration, Saved Workspaces, POP 11-Artifact Generator, Composio Integrations, and Background works.",
};

export const dynamic = "force-dynamic";

export default async function RostrConsolePage({
  searchParams,
}: {
  searchParams?: { skill?: string; goal?: string };
}) {
  return (
    <div className="min-h-screen bg-muted/40">
      <MasterRostrDashboard
        initialSkillSlug={searchParams?.skill}
        initialGoal={searchParams?.goal}
        isAdmin={await isAdmin()}
      />
    </div>
  );
}
