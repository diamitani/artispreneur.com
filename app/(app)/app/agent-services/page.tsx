import { redirect } from "next/navigation";

/** IA v2: the marketplace moved to /app/marketplace. Old links redirect. */
export default function AgentServicesPage() {
  redirect("/app/marketplace");
}
