import type { Metadata } from "next";
import AgentSkillsMarketplace from "@/components/marketplace/AgentSkillsMarketplace";

export const metadata: Metadata = {
  title: "Agent Skills & Services",
  description: "Hire AI agents to get real music business work done across PR, Booking, Distribution, Legal, and Brand.",
};

export default function ServicesPage() {
  return <AgentSkillsMarketplace />;
}
