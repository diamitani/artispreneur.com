import type { Metadata } from "next";
import { ComposeEmail } from "@/components/outreach/ComposeEmail";

export const metadata: Metadata = {
  title: "Outreach",
  description: "Email radio and press from your own address, and see everything that went out.",
};

export default function OutreachPage({ searchParams }: { searchParams?: { to?: string; subject?: string } }) {
  const to = typeof searchParams?.to === "string" ? searchParams.to : "";
  const subject = typeof searchParams?.subject === "string" ? searchParams.subject : "";
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl">Outreach</h1>
        <p className="mt-3 text-sm text-ink-soft">
          Pitch radio and press from your own email address. Replies land in your own inbox, and every send
          is tracked below so follow-ups are easy.
        </p>
      </header>
      <ComposeEmail initialTo={to} initialSubject={subject} />
    </div>
  );
}
