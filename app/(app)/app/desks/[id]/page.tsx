import type { Metadata } from "next";
import DeskWorkspace from "@/components/desks/DeskWorkspace";

export const metadata: Metadata = {
  title: "Desk",
  description: "A desk workspace: agent chat, library, and canvas.",
};

export default function DeskPage({ params }: { params: { id: string } }) {
  return <DeskWorkspace deskId={params.id} />;
}
