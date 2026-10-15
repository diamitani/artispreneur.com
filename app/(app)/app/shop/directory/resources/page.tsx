import type { Metadata } from "next";
import { ResourcesView } from "@/components/directory/ResourcesView";
import { APP_DIRECTORY_PATH } from "@/components/directory/DirectoryView";

export const metadata: Metadata = {
  title: "Free artist resources",
  description: "Verified free tools and services for independent artists: royalties, recording, funding, networking and more.",
};

/** Free artist resources inside the app shell, so the sidebar stays put. */
export default function AppFreeResourcesPage() {
  return <ResourcesView basePath={APP_DIRECTORY_PATH} inApp />;
}
