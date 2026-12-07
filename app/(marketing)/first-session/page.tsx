import type { Metadata } from "next";
import Link from "next/link";
import FirstSessionChooser from "@/components/first-session/FirstSessionChooser";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Choose your first move",
  description: "Start your music business, prepare your EPK and research, or grow through targeted outreach.",
  path: "/first-session",
});

export default function FirstSessionPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading
        as="h1"
        eyebrow="Your first move"
        title="What do you want to get done?"
        sub="Choose a starting point. Artie and your team will help you turn your details into a draft or plan you can review and save."
        className="mb-8"
      />

      <p className="mb-8 rounded-ap border border-line bg-elevated px-4 py-3 text-sm leading-relaxed text-ink-soft">
        New here?{" "}
        <Link href="/intake" className="font-semibold text-brand hover:underline">
          Tell us about your music
        </Link>{" "}
        so your team has context, or choose a starting point below.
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
