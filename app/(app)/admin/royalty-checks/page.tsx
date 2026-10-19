import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import RoyaltyChecksAdmin from "@/components/console/RoyaltyChecksAdmin";

export const metadata = {
  title: "Royalty Health Checks — Admin",
  robots: { index: false, follow: false },
};

/** /admin/royalty-checks — work the Health Check queue and watch the go / no-go gate. Admins only. */
export default async function AdminRoyaltyChecksPage() {
  if (!(await isAdmin())) redirect("/app");
  return <RoyaltyChecksAdmin />;
}
