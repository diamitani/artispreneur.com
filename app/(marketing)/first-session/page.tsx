import type { Metadata } from "next";
import Link from "next/link";
import FirstSessionChooser from "@/components/first-session/FirstSessionChooser";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "First Session — pick one job",
  description:
    "After Intake: pick EIN guide, EPK, or Release plan. Run it on the right team — the deliverable lands in Library. Workspace = teams + Library/Canvas.",
  path: "/first-session",
});

export default function FirstSessionPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading
        as="h1"
        eyebrow="First Session"
        title="Pick one job. Leave with a Library artifact."
        sub="No fake progress meters — you open the right team, run a flagship playbook with the agent, and create_document saves the deliverable to that team's Library. Path C is Workspace-first: teams + Library/Canvas in the browser."
        className="mb-8"
      />

      <p className="mb-8 rounded-ap border border-line bg-elevated px-4 py-3 text-sm leading-relaxed text-ink-soft">
        New here?{" "}
        <Link href="/intake" className="font-semibold text-brand hover:underline">
          Take Intake first
        </Link>{" "}
        (~5 min) so agents know your genre and goals — then come back and pick a job. Already
        finished Intake? Choose below.
      </p>

      <FirstSessionChooser />

      <p className="mt-8 rounded-ap border border-line bg-elevated px-4 py-3 text-sm leading-relaxed text-ink-soft">
        Building your own label?{" "}
        <Link href="/label" className="font-semibold text-brand hover:underline">
          Follow the Start Your Label path
        </Link>{" "}
        — sole proprietor or LLC, EIN, bank account, and how to operate like a label.
      </p>

      <p className="mt-10 text-center text-sm text-ink-soft">
        Prefer the full shop?{" "}
        <Link href="/services" className="font-semibold text-brand hover:underline">
          Browse flagship skills
        </Link>
        {" · "}
        <Link href="/app/desks" className="font-semibold text-brand hover:underline">
          Open Workspace
        </Link>
      </p>
    </div>
  );
}
