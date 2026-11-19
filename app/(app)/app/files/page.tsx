import type { Metadata } from "next";
import FilesClient from "@/components/dashboard/files/FilesClient";

export const metadata: Metadata = {
  title: "Files",
  description:
    "Masters, stems, artwork, EPK assets, and split sheets — everything a release needs, in one place.",
};

export default function FilesPage() {
  return <FilesClient />;
}
