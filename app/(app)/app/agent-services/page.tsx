import { redirect } from "next/navigation";

/** IA v3: the marketplace is now The Artist Shop at /app/shop. Old links redirect. */
export default function AgentServicesPage() {
  redirect("/app/shop");
}
