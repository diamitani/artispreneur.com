import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { readEin } from "@/lib/ein/status";
import { EinSetup } from "@/components/ein/EinSetup";

export const metadata: Metadata = { title: "EIN setup | Artispreneur" };
export const dynamic = "force-dynamic";

export default async function EinPage() {
  if (!isSupabaseConfigured()) return <p className="p-8 text-sm text-ink">Storage isn&apos;t configured.</p>;
  const user = await getRequestUser();
  if (!user) redirect("/login?next=/app/ein");
  const record = await readEin(createServiceClient(), user.id);
  if (!record) return <p className="p-8 text-sm text-ink">We couldn&apos;t load your EIN progress. Refresh to try again.</p>;
  return <EinSetup initial={record} />;
}
