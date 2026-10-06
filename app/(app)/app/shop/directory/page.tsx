import type { Metadata } from "next";
import { DirectoryView } from "@/components/directory/DirectoryView";

export const metadata: Metadata = {
  title: "Industry directory",
  description: "Search venues, curators, press, radio and blogs without leaving your workspace.",
};

/** Industry directory inside the app shell, so the sidebar stays put. */
export default function AppDirectoryPage({ searchParams }: { searchParams?: { category?: string } }) {
  return <DirectoryView category={searchParams?.category} inApp />;
}
