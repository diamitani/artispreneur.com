import type { Metadata } from "next";
import { DirectoryListingView, directoryListingMetadata } from "@/components/directory/DirectoryListingView";
import { absoluteUrl } from "@/lib/seo/site";

/**
 * Public entity pages carry only the imported listing fields today: no
 * unique value block yet. Per the WS8 no-thin-pages rule they ship
 * noindexed (follow on, so link equity still flows) until a listing earns
 * a unique block. They are also excluded from every sitemap.
 */
export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  const base = await directoryListingMetadata(params.id);
  return {
    ...base,
    alternates: { canonical: absoluteUrl(`/directory/${params.id}`) },
    robots: { index: false, follow: true },
  };
}

export default function DirectoryDetailPage({ params }: { params: { id: string } }) {
  return <DirectoryListingView id={params.id} />;
}
