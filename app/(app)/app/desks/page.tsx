import type { Metadata } from "next";
import DesksHome from "@/components/desks/DesksHome";

export const metadata: Metadata = {
  title: "Your AI agent team",
  description: "Your AI agent team: Manager, Business Manager, Publicist, Release Manager, Booking Agent, Content Director and Outreach Manager.",
};

export default function DesksPage() {
  return <DesksHome />;
}
