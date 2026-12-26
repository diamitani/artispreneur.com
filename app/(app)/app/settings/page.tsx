import type { Metadata } from "next";
import Link from "next/link";
import { createServerAuthClient, createServiceClient } from "@/lib/supabase/server";
import { getTier } from "@/lib/entitlements";
import { tierDisplayName } from "@/lib/tiers";
import { RosterAccessCard } from "@/components/roster/RosterAccessCard";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { AiPlansCard } from "@/components/settings/AiPlansCard";
import { ByokCard } from "@/components/settings/ByokCard";
import { ArtieAccessChoices } from "@/components/settings/ArtieAccessChoices";
import { CreditsCard } from "@/components/settings/CreditsCard";
import { ConnectedAppsCard } from "@/components/settings/ConnectedAppsCard";
import { GptConnectionCard } from "@/components/settings/GptConnectionCard";
import { PortalButton } from "@/components/billing/PortalButton";
import { RedeemCodeCard } from "@/components/settings/RedeemCodeCard";
import { PointsReferralCard } from "@/components/settings/PointsReferralCard";

export const metadata: Metadata = {
  title: "Settings",
  description: "Account settings for the Artispreneur agent console.",
};

export default async function SettingsPage({ searchParams }: { searchParams?: { purchase?: string; code?: string } }) {
  const supabase = createServerAuthClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const tier = user ? await getTier(createServiceClient(), user.id) : "free";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <header className="mb-10">
        <h1 className="font-display text-3xl sm:text-4xl">Settings</h1>
        <Link href="/app/settings/memory" className="mt-4 inline-flex text-sm text-brand underline">Review what Artie remembers</Link>
      </header>

      <div className="space-y-4">
        <ArtieAccessChoices />
        <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
          <h2 className="font-display text-lg">Account</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Email</dt>
              <dd className="font-medium text-ink">{user?.email ?? "Not available"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Signed in since</dt>
              <dd className="font-medium text-ink">
                {user?.created_at ? new Date(user.created_at).toLocaleDateString() : "Not available"}
              </dd>
            </div>
          </dl>
          <div className="mt-4 border-t border-line pt-4">
            <SignOutButton email={user?.email ?? undefined} />
          </div>
        </section>

        <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
          <h2 className="font-display text-lg">Billing</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Subscription</dt>
              <dd className="font-medium text-ink">
                {user ? tierDisplayName(tier) : "Sign in to view"}
              </dd>
            </div>
          </dl>
          <p className="mt-2 text-sm text-ink-soft">
            Manage your subscription, update your payment method, or download
            invoices via the Stripe billing portal.
          </p>
          <div className="mt-4 border-t border-line pt-4">
            <PortalButton className="rounded-ap border border-brand px-4 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white" />
          </div>
        </section>

        {user ? <RedeemCodeCard initialCode={(searchParams?.code ?? "").slice(0, 40)} tier={tier} /> : null}

        <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
          <h2 className="font-display text-lg">Take it with you</h2>
          <p className="mt-2 text-sm text-ink-soft">
            Download every skill and prompt, with step-by-step setup for a ChatGPT Custom GPT, Claude, Cursor and other AI tools.
            Included with All-Access. It contains the playbooks only, not your personal data. Single agents and skills are on the{" "}
            <Link href="/marketplace?tab=downloads" className="underline">marketplace</Link>.
          </p>
          <a
            href="/api/skills/export-all"
            className="mt-4 inline-block rounded-ap border border-brand px-4 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
          >
            Download everything (.zip)
          </a>
        </section>

        <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
          <h2 className="font-display text-lg">Your AI keys</h2>
          <p className="mt-2 text-sm text-ink-soft">
            Add your own free AI key (Gemini, OpenRouter, Groq and more) and Ask Artie runs on it with no daily message cap.
            Keys are encrypted at rest and never shown again after saving. Step-by-step guide:{" "}
            <Link href="/free-ai-key" className="underline">how to get a free AI key</Link>.
          </p>
          <Link href="/app/settings/keys" className="mt-4 inline-block rounded-ap border border-brand px-4 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white">
            Manage AI keys
          </Link>
        </section>

        <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
          <h2 className="font-display text-lg">Your email address</h2>
          <p className="mt-2 text-sm text-ink-soft">
            Send radio and press outreach from your own address (like you@yourdomain.co.uk) instead of an
            Artispreneur address. Replies land in your own inbox and every send is tracked.
          </p>
          <Link href="/app/settings/email" className="mt-4 inline-block rounded-ap border border-brand px-4 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white">
            Manage your email
          </Link>
        </section>

        {user ? <PointsReferralCard userId={user.id} /> : null}
        <CreditsCard justPurchased={searchParams?.purchase === "success"} />
        {process.env.ARTISPRENEUR_AI_PLANS_ENABLED === "true" && process.env.ARTISPRENEUR_CREDITS_ENABLED !== "true" && <AiPlansCard />}
        {process.env.ARTISPRENEUR_BYOK_ENABLED === "true" && <div id="byok"><ByokCard /></div>}
        {user ? <RosterAccessCard userId={user.id} /> : null}
        <ConnectedAppsCard />
        <GptConnectionCard />

        <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
          <h2 className="font-display text-lg">Connections</h2>
          <p className="mt-2 text-sm text-ink-soft">
            Connect Gmail, Drive, Spotify and the other apps your business runs on, so your agents can work through them.
          </p>
          <Link href="/app/connections" className="mt-4 inline-block rounded-ap border border-brand px-4 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white">
            Manage connections
          </Link>
        </section>

        <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
          <h2 className="font-display text-lg">Console theme</h2>
          <p className="mt-2 text-sm text-ink-soft">
            The console runs the Signal theme: white surfaces, hairline borders, a
            single press-red accent, and gold highlights — one unified identity
            across chat, projects, services, and catalog, matching the public site.
          </p>
        </section>

        <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap">
          <h2 className="font-display text-lg">Your data</h2>
          <p className="mt-2 text-sm text-ink-soft">
            Projects and project chats are saved in this browser. Your catalog lives in your
            Artispreneur account. The agent never asks for or stores SSN or other raw
            identification numbers. Business filings are always reviewed and submitted by you.
          </p>
        </section>
      </div>
    </div>
  );
}
