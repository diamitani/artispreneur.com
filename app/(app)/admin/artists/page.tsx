import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import ArtistListingsAdmin from "@/components/console/ArtistListingsAdmin";

export const metadata = {
  title: "Artist listings — Admin",
  robots: { index: false, follow: false },
};

/** /admin/artists — import your artist list and approve claim requests. Admins only. */
export default async function AdminArtistsPage() {
  if (!(await isAdmin())) redirect("/app");
  return <ArtistListingsAdmin />;
}
