import type { Metadata } from "next";
import { ResourcesView } from "@/components/directory/ResourcesView";
import { PUBLIC_DIRECTORY_PATH } from "@/components/directory/DirectoryView";
import { FREE_RESOURCES } from "@/lib/artist-resources";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: `${FREE_RESOURCES.length} free resources for independent artists`,
  description:
    "Verified free tools and services for independent artists — PRO and royalty registration, DAWs, distribution, funding and networking. Checked against each company's own site.",
  path: "/directory/resources",
});

/** Public free artist resources. The signed-in copy lives at /app/shop/directory/resources. */
export default function FreeResourcesPage() {
  return <ResourcesView basePath={PUBLIC_DIRECTORY_PATH} />;
}
