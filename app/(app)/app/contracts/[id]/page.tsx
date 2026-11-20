import type { Metadata } from "next";
import ContractEditor from "@/components/dashboard/contracts/ContractEditor";

export const metadata: Metadata = {
  title: "Contract",
  description:
    "Draft a split sheet, sync license, or booking agreement. General information only, not legal advice.",
};

interface PageProps {
  params: { id: string };
  searchParams?: { title?: string; counterparty?: string; type?: string };
}

/**
 * Contract editor. `id === "new"` starts a blank draft; CRM record
 * links pre-fill `counterparty` (and optionally `title`/`type`) via
 * search params. Prefill only — nothing saves until Save draft.
 */
export default function ContractEditorPage({ params, searchParams }: PageProps) {
  const prefill = {
    title: typeof searchParams?.title === "string" ? searchParams.title : undefined,
    counterparty:
      typeof searchParams?.counterparty === "string"
        ? searchParams.counterparty
        : undefined,
    type: typeof searchParams?.type === "string" ? searchParams.type : undefined,
  };
  return <ContractEditor contractId={params.id} prefill={prefill} />;
}
