import type { Metadata } from "next";
import { BookingFollowUp } from "@/components/artie/BookingFollowUp";

export const metadata: Metadata = {
  title: "Follow up on a booking | Artie",
  description: "Prepare a booking follow-up with your published press kit. Nothing is sent.",
  robots: { index: false, follow: false },
};

export default function BookingFollowUpPage() {
  return <BookingFollowUp />;
}
