import type { Metadata } from "next";
import CrmRecordClient from "@/components/dashboard/crm/CrmRecordClient";

export const metadata: Metadata = {
  title: "Contact",
  description: "One booking contact, venue, label, manager, or sync buyer.",
};

interface PageProps {
  params: { id: string };
}

export default function CrmRecordPage({ params }: PageProps) {
  return <CrmRecordClient id={params.id} />;
}
