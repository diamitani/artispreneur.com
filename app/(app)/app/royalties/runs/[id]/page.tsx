import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/ui/primitives";
import RunReview from "@/components/royalties/RunReview";
import { runnerEnabled } from "@/lib/royalties/runner/drivers/playwright-cdp";

export const metadata: Metadata = { title: "Review registration · Artispreneur" };
export const dynamic = "force-dynamic";

export default function RunPage({ params }: { params: { id: string } }) {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader eyebrow="PRO & royalties" title="Review and confirm" description="Check every field. Nothing is submitted until you confirm this exact plan." />
      <Card className="p-6">
        <RunReview id={params.id} runnerReady={runnerEnabled()} />
      </Card>
    </div>
  );
}
