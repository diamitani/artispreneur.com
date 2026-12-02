"use client";

import { useRouter } from "next/navigation";
import MoveToSection, { type SectionOption } from "@/components/library/MoveToSection";

/** The Section dropdown on a contract's page: saves through the contract's own API. */
export default function ContractSection({ contractId, folderId, sections }: { contractId: string; folderId: string | null; sections: SectionOption[] }) {
  const router = useRouter();
  return (
    <MoveToSection
      value={folderId}
      sections={sections}
      onMove={async (next) => {
        const res = await fetch(`/api/vault/contracts/${contractId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ folderId: next }),
        }).catch(() => null);
        if (!res?.ok) {
          const body = (await res?.json().catch(() => null)) as { error?: string } | null;
          return body?.error ?? "Couldn't move it. Try again.";
        }
        router.refresh();
        return null;
      }}
    />
  );
}
