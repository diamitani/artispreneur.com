import { redirect } from "next/navigation";
import { getRequestUser } from "@/lib/supabase/server";
import { AdminDashboard } from "@/components/console/AdminDashboard";

const OPERATOR_EMAILS = [
  "patrick@artispreneur.com",
  "patrick@diamitani.com",
];

/**
 * /admin — Operator console.
 *
 * Gated by email allowlist. Shows platform metrics, user management,
 * and operational controls. This page never renders for non-operators.
 */
export default async function AdminPage() {
  const user = await getRequestUser();
  if (!user?.email || !OPERATOR_EMAILS.includes(user.email.toLowerCase())) {
    redirect("/app");
  }

  return <AdminDashboard operatorEmail={user.email} />;
}

export const metadata = {
  title: "Admin Console",
  robots: { index: false, follow: false },
};
