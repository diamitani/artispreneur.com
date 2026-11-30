import type { Metadata } from "next";
import ProjectDetailClient from "@/components/agent/ProjectDetailClient";

export const metadata: Metadata = {
  title: "Project",
  description: "Agent chats grouped under one project.",
};

interface PageProps {
  params: { id: string };
}

export default function AgentProjectDetailPage({ params }: PageProps) {
  return <ProjectDetailClient projectId={params.id} />;
}
