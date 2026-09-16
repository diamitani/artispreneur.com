import type { Metadata } from "next";
import ProjectsClient from "@/components/agent/ProjectsClient";

export const metadata: Metadata = {
  title: "Projects",
  description: "Group agent chats around one body of work.",
};

export default function ProjectsPage() {
  return <ProjectsClient />;
}
