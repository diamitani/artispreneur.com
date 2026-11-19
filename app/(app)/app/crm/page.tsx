import type { Metadata } from "next";
import CrmListClient from "@/components/dashboard/crm/CrmListClient";

export const metadata: Metadata = {
  title: "CRM",
  description:
    "Booking contacts, venues, labels, managers, press, and sync buyers — the people who can move a release.",
};

interface PageProps {
  searchParams?: { q?: string };
}

/** CRM list. `?q=` pre-fills search (from the command palette). */
export default function CrmPage({ searchParams }: PageProps) {
  const q = typeof searchParams?.q === "string" ? searchParams.q : "";
  return <CrmListClient initialQuery={q} />;
}
