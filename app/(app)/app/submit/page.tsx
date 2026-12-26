import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { SubmitBoard } from "@/components/submit/SubmitBoard";

export const metadata: Metadata = { title: "Submit your music | Artispreneur" };
export const dynamic = "force-dynamic";

export default async function SubmitPage() {
  if (!isSupabaseConfigured()) return <p className="p-8 text-sm text-ink">Storage isn&apos;t configured.</p>;
  if (!(await getRequestUser())) redirect("/login?next=/app/submit");
  return <SubmitBoard />;
}
