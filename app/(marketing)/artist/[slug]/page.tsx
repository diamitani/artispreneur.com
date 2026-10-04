import { redirect } from "next/navigation";

/** Old singular URL — the one real artist page lives at /artists/<slug>. */
export default function LegacyArtistRedirect({ params }: { params: { slug: string } }) {
  redirect(`/artists/${encodeURIComponent(params.slug)}`);
}
