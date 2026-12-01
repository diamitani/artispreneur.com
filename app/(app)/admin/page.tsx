import { redirect } from "next/navigation";
import { getRequestUser } from "@/lib/supabase/server";
import { AdminDashboard } from "@/components/console/AdminDashboard";

import { isAdmin } from "@/lib/admin";

/** Same server authorization as the admin APIs. Bootstrap fallback remains pending owner role verification. */
export default async function AdminPage() {
  const user = await getRequestUser();
  if (!user?.email || !(await isAdmin())) {
    redirect("/app");
  }

  return <AdminDashboard operatorEmail={user.email} />;
}

export const metadata = {
  title: "Admin Console",
  robots: { index: false, follow: false },
};
