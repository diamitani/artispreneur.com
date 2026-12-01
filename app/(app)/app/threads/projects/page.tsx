import type { Metadata } from "next";
import ProjectsClient from "@/components/agent/ProjectsClient";

export const metadata: Metadata = {
  title: "Projects",
  description: "Agent chats grouped into projects around one body of work.",
};

export default function AgentProjectsPage() {
  return <ProjectsClient />;
}
