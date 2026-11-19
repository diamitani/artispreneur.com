import type { Metadata } from "next";
import ContractsClient from "@/components/dashboard/contracts/ContractsClient";

export const metadata: Metadata = {
  title: "Contracts",
  description:
    "Split sheets, sync licenses, and booking agreements — drafted in plain language, reviewed by you.",
};

export default function ContractsPage() {
  return <ContractsClient />;
}
