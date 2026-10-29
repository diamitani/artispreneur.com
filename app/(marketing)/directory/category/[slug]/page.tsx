import { notFound } from "next/navigation";
import { DirectoryHubPage } from "@/components/content/DirectoryHubPage";
import { getDirectoryHub, ALL_DIRECTORY_HUBS } from "@/lib/seo/directory-hubs";
import { pageMetadata } from "@/lib/seo/site";

const KIND = "category" as const;

export function generateStaticParams() {
  return ALL_DIRECTORY_HUBS.filter((h) => h.kind === KIND).map((h) => ({ slug: h.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }) {
  const hub = getDirectoryHub(KIND, params.slug);
  if (!hub) return { title: "Directory hub not found" };
  return pageMetadata({
    title: `${hub.name} | Music Industry Directory`,
    description: hub.answer,
    path: `/directory/${KIND}/${hub.slug}`,
  });
}

export default function Page({ params }: { params: { slug: string } }) {
  const hub = getDirectoryHub(KIND, params.slug);
  if (!hub) notFound();
  return <DirectoryHubPage hub={hub} />;
}
