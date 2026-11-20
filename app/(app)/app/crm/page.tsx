import type { Metadata } from "next";
import CrmListClient from "@/components/dashboard/crm/CrmListClient";
import { canonicalCategory } from "@/lib/directory";

export const metadata: Metadata = {
  title: "Contacts",
  description:
    "Booking contacts, venues, labels, managers, press, and sync buyers — the people who can move a release.",
};

interface PageProps {
  searchParams?: { q?: string; category?: string; genre?: string; state?: string };
}

/**
 * Contacts list (CRM). `?q=` pre-fills search (from the command
 * palette); `?category=` / `?genre=` / `?state=` open one directory
 * (from a membership chip on a list row or a record page). Values pass
 * straight through to the list client — the API expands canonical
 * category labels to every raw spelling it covers.
 */
export default function CrmPage({ searchParams }: PageProps) {
  const q = typeof searchParams?.q === "string" ? searchParams.q : "";
  // Canonicalize: membership chips carry the RAW db category (the API
  // expands canonical labels, so both spellings query the same rows),
  // but the filter selects list canonical labels — so the page boundary
  // normalizes to the canonical label before the client ever sees it.
  const category =
    typeof searchParams?.category === "string"
      ? canonicalCategory(searchParams.category) || "All"
      : "All";
  const genre =
    typeof searchParams?.genre === "string" ? searchParams.genre : "All";
  const state =
    typeof searchParams?.state === "string" ? searchParams.state : "All";
  return (
    <CrmListClient
      initialQuery={q}
      initialCategory={category}
      initialGenre={genre}
      initialState={state}
    />
  );
}
