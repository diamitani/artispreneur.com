import type { Metadata } from "next";
import AsanaProjectWorkspace from "@/components/projects/AsanaProjectWorkspace";

export const metadata: Metadata = {
  title: "Operations Workspace & Roadmap",
  description: "Asana-grade release management, PRO royalty collection, and real-time execution with Artie.",
};

export default function ProjectsPage() {
  return <AsanaProjectWorkspace />;
}
