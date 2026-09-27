import type { Metadata } from "next";
import ArtistsDirectoryClient from "@/components/artists/ArtistsDirectoryClient";

export const metadata: Metadata = {
  title: "Independent Artist Directory — Verified Sovereign Creators",
  description:
    "Discover verified independent music creators building 72-year catalogue wealth on Artispreneur. Listen to sound previews, inspect executive EPKs, and book verified talent.",
};

export default function ArtistsPage() {
  return <ArtistsDirectoryClient />;
}
