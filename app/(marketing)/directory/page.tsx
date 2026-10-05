import { DirectoryView } from "@/components/directory/DirectoryView";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";

export const metadata = {
  title: `Industry Directory — ${DIRECTORY_TOTAL_LABEL}+ venues & contacts`,
  description: `One of the largest music-industry directories an independent artist can search: ${DIRECTORY_TOTAL_LABEL}+ venues, studios, curators, press, radio, and blogs. Browse free; sign in for contacts and CSV at no extra cost.`,
};

type PageProps = {
  searchParams?: { category?: string };
};

/** Public industry directory. The signed-in copy lives at /app/marketplace/directory. */
export default function DirectoryPage({ searchParams }: PageProps) {
  return <DirectoryView category={searchParams?.category} />;
}
