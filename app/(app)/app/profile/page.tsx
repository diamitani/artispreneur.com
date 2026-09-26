import type { Metadata } from "next";
import ArtistProfileClient from "@/components/profile/ArtistProfileClient";

export const metadata: Metadata = {
  title: "Artist profile",
  description: "Manage the personal facts and private source files your Artispreneur agent uses.",
};

export default function ArtistProfilePage() {
  return <ArtistProfileClient />;
}
