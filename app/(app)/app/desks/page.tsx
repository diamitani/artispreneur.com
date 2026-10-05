import type { Metadata } from "next";
import DesksHome from "@/components/desks/DesksHome";

export const metadata: Metadata = {
  title: "Teams",
  description: "Your artist workspaces: Home Base, Business, Press, Release, Booking, and Content teams.",
};

export default function DesksPage() {
  return <DesksHome />;
}
