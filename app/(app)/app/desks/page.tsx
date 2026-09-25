import type { Metadata } from "next";
import DesksHome from "@/components/desks/DesksHome";

export const metadata: Metadata = {
  title: "Desks",
  description: "Your artist workspaces: Main, Business, Press, Release, Booking, and Content desks.",
};

export default function DesksPage() {
  return <DesksHome />;
}
