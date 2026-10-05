import { DirectoryListingView, directoryListingMetadata } from "@/components/directory/DirectoryListingView";

export function generateMetadata({ params }: { params: { id: string } }) {
  return directoryListingMetadata(params.id);
}

export default function DirectoryDetailPage({ params }: { params: { id: string } }) {
  return <DirectoryListingView id={params.id} />;
}
