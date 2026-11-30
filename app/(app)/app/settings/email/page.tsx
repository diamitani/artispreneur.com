import type { Metadata } from "next";
import { SmtpAccountsManager } from "@/components/settings/SmtpAccountsManager";

export const metadata: Metadata = {
  title: "Your email address",
  description: "Send radio and press outreach from your own email address, and see everything that went out.",
};

export default function EmailSettingsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">Settings</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl">Your email address</h1>
        <p className="mt-3 text-sm text-ink-soft">
          Pitch radio and press from your own address (like you@yourdomain.co.uk) instead of an Artispreneur
          address - replies land in your own inbox, and every send is tracked below.
        </p>
      </header>
      <SmtpAccountsManager />
    </div>
  );
}
