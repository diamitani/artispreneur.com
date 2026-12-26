import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { BookingBoard } from "@/components/booking/BookingBoard";

export const metadata: Metadata = { title: "Get booked | Artispreneur" };
export const dynamic = "force-dynamic";

export default async function BookingPage() {
  if (!isSupabaseConfigured()) return <p className="p-8 text-sm text-ink">Storage isn&apos;t configured.</p>;
  if (!(await getRequestUser())) redirect("/login?next=/app/booking");
  return <BookingBoard />;
}
