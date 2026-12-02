import type { Metadata } from "next";
import { LockKey } from "@phosphor-icons/react/dist/ssr";
import { PageHeader } from "@/components/ui/primitives";
import ReviewPaste from "@/components/contracts/ReviewPaste";

export const metadata: Metadata = {
  title: "Review a contract",
  description: "Paste a contract someone sent you and see the clauses to watch, in plain English, before you sign.",
};

export default function ReviewContractPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="Contracts · Review"
        title="Got a contract? Check it before you sign"
        description="Paste the text of a deal someone sent you. You’ll see every clause that commonly costs artists money or rights, why it matters, and what to ask for instead."
      />
      <ReviewPaste />
      <p className="flex items-start gap-2 text-sm text-ink-soft">
        <LockKey className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" />
        The check runs in your browser. The text isn’t saved, uploaded or sent to an AI model. To keep a copy, upload the signed PDF from the Contracts overview.
      </p>
    </div>
  );
}
