import { APP_DIRECTORY_PATH } from "@/components/directory/DirectoryView";
import { DirectoryListingView, directoryListingMetadata } from "@/components/directory/DirectoryListingView";

export function generateMetadata({ params }: { params: { id: string } }) {
  return directoryListingMetadata(params.id);
}

/** One directory listing inside the app shell. */
export default function AppDirectoryListingPage({ params }: { params: { id: string } }) {
  return <DirectoryListingView id={params.id} basePath={APP_DIRECTORY_PATH} />;
}
