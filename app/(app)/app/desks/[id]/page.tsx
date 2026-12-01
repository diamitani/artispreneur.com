import type { Metadata } from "next";
import DeskWorkspace from "@/components/desks/DeskWorkspace";

export const metadata: Metadata = {
  title: "Agent",
  description: "A team workspace: agent chat, library, and canvas.",
};

export default function DeskPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { skill?: string; item?: string };
}) {
  return <DeskWorkspace deskId={params.id} initialSkill={searchParams.skill ?? null} initialItem={searchParams.item ?? null} />;
}
