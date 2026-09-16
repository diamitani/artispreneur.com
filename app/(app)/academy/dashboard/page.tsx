import { redirect } from "next/navigation";
import { getRequestUser } from "@/lib/supabase/server";
import { DashboardClient } from "./DashboardClient";

export const metadata = {
  title: "My Academy Dashboard",
  description: "Track your Artispreneur Academy progress, XP, streaks, badges, and certificates.",
};

export default async function AcademyDashboardPage() {
  const user = await getRequestUser();
  if (!user) redirect("/login?next=/academy/dashboard");
  return <DashboardClient />;
}
