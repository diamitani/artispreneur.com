import type { Metadata } from "next";
import { LockKey } from "@phosphor-icons/react/dist/ssr";
import { PageHeader } from "@/components/ui/primitives";
import ReviewPaste from "@/components/contracts/ReviewPaste";
import { contractAiConfigured } from "@/lib/contracts/agent";

export const metadata: Metadata = {
  title: "Review a contract",
  description: "Upload or paste a contract someone sent you and get a plain-English analysis of the money, rights and risks before you sign.",
};

export const dynamic = "force-dynamic";

export default function ReviewContractPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="Contracts · Review"
        title="Got a contract? Check it before you sign"
        description="Upload the file or paste the text of a deal someone sent you. Artie explains who gets paid what, who owns what, and which clauses to push back on, and shows the exact words it’s talking about."
      />
      <ReviewPaste aiAvailable={contractAiConfigured()} />
      <p className="flex items-start gap-2 text-sm text-ink-soft">
        <LockKey className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" />
        What you upload or paste here is read for this request only and isn’t saved to your account. To keep a contract, upload it from the Contracts overview. This is not legal advice.
      </p>
    </div>
  );
}
